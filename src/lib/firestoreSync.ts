import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase.ts';
import { canonicalWordKey } from './tutorFeedbackParser.ts';
import type { LocalStoreState } from './localStore.ts';

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        result[key] = stripUndefined(val);
      }
    }
    return result as T;
  }
  return value;
}

export async function ensureUserProfileDoc(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const email = (user.email || '').slice(0, 320);
  const displayName = (user.displayName || user.email || 'Власник').slice(0, 120);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        uid: user.uid,
        email,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    const existingData = snap.data() as { email?: string; displayName?: string };
    if (existingData.email !== email || existingData.displayName !== displayName) {
      try {
        await updateDoc(ref, {
          email,
          displayName,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }
}

function getWordSyncKey(en: string): string {
  return canonicalWordKey(en) || en.trim().toLowerCase();
}

function mergeDeletedWordMaps(
  cloudMap?: Record<string, number>,
  localMap?: Record<string, number>
): Record<string, number> {
  const merged: Record<string, number> = {};
  for (const src of [cloudMap, localMap]) {
    if (!src || typeof src !== 'object') continue;
    for (const [k, ts] of Object.entries(src)) {
      if (!k || typeof ts !== 'number' || !Number.isFinite(ts)) continue;
      merged[k] = Math.max(merged[k] || 0, ts);
    }
  }
  return merged;
}

function isWordTombstoned(
  word: LocalStoreState['words'][number],
  deletedMap: Record<string, number>
): boolean {
  const key = getWordSyncKey(word.en);
  if (!key) return false;
  const deletedAt = deletedMap[key];
  if (!deletedAt) return false;
  const createdAtMs = word.createdAt ? Date.parse(word.createdAt) : 0;
  return !Number.isFinite(createdAtMs) || deletedAt >= createdAtMs;
}

function mergeWords(
  cloudWords: LocalStoreState['words'],
  localWords: LocalStoreState['words'],
  deletedMap: Record<string, number>
) {
  const cloudByKey = new Map<string, number>();
  const merged: LocalStoreState['words'] = [];
  let changed = false;

  for (const cw of cloudWords) {
    if (isWordTombstoned(cw, deletedMap)) {
      changed = true;
      continue;
    }
    const key = getWordSyncKey(cw.en);
    if (!key) continue;
    if (cloudByKey.has(key)) {
      changed = true;
      continue;
    }
    cloudByKey.set(key, merged.length);
    merged.push({ ...cw });
  }

  for (const lw of localWords) {
    if (isWordTombstoned(lw, deletedMap)) continue;
    const key = getWordSyncKey(lw.en);
    if (!key) continue;
    const existingIdx = cloudByKey.get(key);
    if (existingIdx !== undefined) {
      const cw = merged[existingIdx];
      const cwMissing = !cw.uk?.trim() || cw.uk.trim().toLowerCase() === 'уточнити переклад';
      const lwHas = lw.uk?.trim() && lw.uk.trim().toLowerCase() !== 'уточнити переклад';
      if (cwMissing && lwHas) {
        merged[existingIdx] = { ...cw, uk: lw.uk, needsReview: false };
        changed = true;
      }
      continue;
    }
    cloudByKey.set(key, merged.length);
    merged.push(lw);
    changed = true;
  }
  return { merged, changed };
}

function mergeByKey<T>(
  cloudList: T[] | undefined,
  localList: T[] | undefined,
  getKey: (item: T) => string
): { merged: T[]; changed: boolean } {
  const base = Array.isArray(cloudList) ? [...cloudList] : [];
  const seen = new Set(base.map(getKey));
  let changed = false;
  for (const item of localList || []) {
    const k = getKey(item);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    base.push(item);
    changed = true;
  }
  return { merged: base, changed };
}

export async function loadCloudAppState(
  user: User,
  localState: LocalStoreState
): Promise<LocalStoreState> {
  await ensureUserProfileDoc(user);

  const path = `users/${user.uid}/appState/main`;
  const stateRef = doc(db, 'users', user.uid, 'appState', 'main');

  let snap;
  try {
    snap = await getDoc(stateRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap.exists()) {
    const docData = snap.data() as { state?: LocalStoreState };
    if (docData?.state && typeof docData.state === 'object') {
      const cloudState = docData.state;
      const mergedDeletedMap = mergeDeletedWordMaps(
        cloudState.deletedWordMap,
        localState.deletedWordMap
      );

      // If this browser only just ran starter auto-seeding without user edits,
      // trust the authoritative cloud state completely and never inject starter words back.
      if (localState.isAutoSeedOnly) {
        const cleanCloudWords = (cloudState.words || []).filter(
          (w) => !isWordTombstoned(w, mergedDeletedMap)
        );
        return {
          ...localState,
          ...cloudState,
          isAutoSeedOnly: false,
          initialAssetsSeededV1: true,
          deletedWordMap: mergedDeletedMap,
          words: cleanCloudWords,
          user: {
            ...localState.user,
            ...cloudState.user,
            uid: user.uid,
            email: user.email || cloudState.user?.email || localState.user.email,
            displayName:
              user.displayName ||
              cloudState.user?.displayName ||
              localState.user.displayName,
          },
        };
      }

      const cloudLockMs = cloudState.baseLockedAt ? Date.parse(cloudState.baseLockedAt) : 0;
      const localLockMs = localState.baseLockedAt ? Date.parse(localState.baseLockedAt) : 0;
      const localUpdatedMs = localState.localUpdatedAt || 0;
      const cloudUpdatedMs = cloudState.localUpdatedAt || 0;
      const cloudWordsList = cloudState.words || [];
      const localWordsList = localState.words || [];

      let resolvedWords: LocalStoreState['words'];
      let wordsChanged = false;

      if (cloudLockMs > localLockMs && cloudLockMs >= localUpdatedMs) {
        resolvedWords = cloudWordsList.filter((w) => !isWordTombstoned(w, mergedDeletedMap));
        wordsChanged = resolvedWords.length !== cloudWordsList.length;
      } else if (localLockMs > cloudLockMs && localLockMs >= cloudUpdatedMs) {
        resolvedWords = localWordsList.filter((w) => !isWordTombstoned(w, mergedDeletedMap));
        wordsChanged = true;
      } else if (localUpdatedMs > cloudUpdatedMs) {
        // Single-owner app: newer local edits/deletions are authoritative and replace older cloud list
        resolvedWords = localWordsList.filter((w) => !isWordTombstoned(w, mergedDeletedMap));
        wordsChanged = true;
      } else if (cloudUpdatedMs > localUpdatedMs) {
        resolvedWords = cloudWordsList.filter((w) => !isWordTombstoned(w, mergedDeletedMap));
        wordsChanged = resolvedWords.length !== cloudWordsList.length;
      } else {
        const wordsMerge = mergeWords(
          cloudWordsList,
          localWordsList,
          mergedDeletedMap
        );
        resolvedWords = wordsMerge.merged;
        wordsChanged = wordsMerge.changed;
      }

      const fbMerge = mergeByKey(
        cloudState.tutorFeedbacks,
        localState.tutorFeedbacks,
        (f) => `${f.date}|${(f.rawText || '').slice(0, 140).trim().toLowerCase()}`
      );
      const propMerge = mergeByKey(
        cloudState.developerProposals,
        localState.developerProposals,
        (p) => p.title.trim().toLowerCase()
      );
      const mistakeMerge = mergeByKey(
        cloudState.mistakes,
        localState.mistakes,
        (m) => `${m.userFragment.trim().toLowerCase()}|${m.correction.trim().toLowerCase()}`
      );
      const writingLogsMerge = mergeByKey(
        cloudState.screenwritingLogs || [],
        localState.screenwritingLogs || [],
        (l) => `${l.date}|${l.projectOrScene.trim().toLowerCase()}|${l.pagesWritten}|${(l.whatWorkedUk || '').slice(0, 40)}`
      );

      const merged: LocalStoreState = {
        ...localState,
        ...cloudState,
        isAutoSeedOnly: false,
        deletedWordMap: mergedDeletedMap,
        baseLockedAt:
          localLockMs >= cloudLockMs
            ? localState.baseLockedAt || cloudState.baseLockedAt
            : cloudState.baseLockedAt,
        baseWordsCount:
          localLockMs >= cloudLockMs
            ? localState.baseWordsCount ?? cloudState.baseWordsCount
            : cloudState.baseWordsCount,
        localUpdatedAt: Math.max(localUpdatedMs, cloudUpdatedMs, Date.now()),
        initialAssetsSeededV1: Boolean(
          cloudState.initialAssetsSeededV1 || localState.initialAssetsSeededV1
        ),
        translationsBackfilledV1: Boolean(
          cloudState.translationsBackfilledV1 || localState.translationsBackfilledV1
        ),
        nextId: Math.max(cloudState.nextId || 100, localState.nextId || 100),
        words: resolvedWords,
        tutorFeedbacks: fbMerge.merged,
        developerProposals: propMerge.merged,
        mistakes: mistakeMerge.merged,
        screenwritingLogs: writingLogsMerge.merged,
        user: {
          ...localState.user,
          ...cloudState.user,
          uid: user.uid,
          email: user.email || cloudState.user?.email || localState.user.email,
          displayName:
            user.displayName ||
            cloudState.user?.displayName ||
            localState.user.displayName,
        },
      };

      if (wordsChanged || fbMerge.changed || propMerge.changed || mistakeMerge.changed) {
        await writeCloudAppState(user, merged);
      }

      return merged;
    }
  }

  const initialForUser: LocalStoreState = {
    ...localState,
    isAutoSeedOnly: false,
    user: {
      ...localState.user,
      uid: user.uid,
      email: user.email || localState.user.email,
      displayName: user.displayName || localState.user.displayName,
    },
  };

  try {
    await setDoc(stateRef, {
      uid: user.uid,
      state: stripUndefined(initialForUser),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return initialForUser;
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;
let pendingState: LocalStoreState | null = null;

export function queueCloudAppStateSave(state: LocalStoreState) {
  const user = auth.currentUser;
  if (!user) return;

  pendingState = state;
  if (syncTimer) {
    clearTimeout(syncTimer);
  }
  syncTimer = setTimeout(() => {
    const snapshot = pendingState;
    pendingState = null;
    syncTimer = null;
    if (!snapshot || !auth.currentUser) return;
    void writeCloudAppState(auth.currentUser, snapshot).catch((err) => {
      console.error('Cloud sync failed:', err);
    });
  }, 400);
}

export function flushPendingCloudSave() {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  const snapshot = pendingState;
  pendingState = null;
  if (!snapshot || !auth.currentUser) return;
  void writeCloudAppState(auth.currentUser, snapshot).catch((err) => {
    console.error('Cloud flush failed:', err);
  });
}

export async function syncLocalStateToCloudNow(state: LocalStoreState): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  pendingState = null;
  await writeCloudAppState(user, state);
}

export async function overwriteCloudWithLocalState(
  user: User,
  state: LocalStoreState
): Promise<void> {
  await ensureUserProfileDoc(user);
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  pendingState = null;
  await writeCloudAppState(user, state);
}

async function writeCloudAppState(user: User, state: LocalStoreState): Promise<void> {
  const path = `users/${user.uid}/appState/main`;
  const stateRef = doc(db, 'users', user.uid, 'appState', 'main');
  const cleanState = stripUndefined({
    ...state,
    isAutoSeedOnly: false,
    user: {
      ...state.user,
      uid: user.uid,
      email: user.email || state.user.email,
    },
  });

  const approxSize = JSON.stringify(cleanState).length;
  if (approxSize > 950_000) {
    console.warn(`Стан застосунку (${approxSize} байт) майже досяг ліміту Firestore 1 МБ.`);
  }

  try {
    await updateDoc(stateRef, {
      state: cleanState,
      updatedAt: serverTimestamp(),
    });
  } catch (updateErr) {
    try {
      await ensureUserProfileDoc(user);
      await setDoc(stateRef, {
        uid: user.uid,
        state: cleanState,
        updatedAt: serverTimestamp(),
      });
    } catch (createErr) {
      handleFirestoreError(createErr ?? updateErr, OperationType.WRITE, path);
    }
  }
}
