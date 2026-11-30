import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase.ts';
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
  const displayName = (user.displayName || user.email || 'Користувач').slice(0, 120);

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
      const merged: LocalStoreState = {
        ...localState,
        ...docData.state,
        user: {
          ...localState.user,
          ...docData.state.user,
          uid: user.uid,
          email: user.email || docData.state.user?.email || localState.user.email,
          displayName:
            user.displayName ||
            docData.state.user?.displayName ||
            localState.user.displayName,
        },
      };
      return merged;
    }
  }

  const initialForUser: LocalStoreState = {
    ...localState,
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
    if (!snapshot || !auth.currentUser) return;
    void writeCloudAppState(auth.currentUser, snapshot).catch((err) => {
      console.error('Cloud sync failed:', err);
    });
  }, 600);
}

async function writeCloudAppState(user: User, state: LocalStoreState): Promise<void> {
  const path = `users/${user.uid}/appState/main`;
  const stateRef = doc(db, 'users', user.uid, 'appState', 'main');
  const cleanState = stripUndefined({
    ...state,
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
    // If document doesn't exist yet, ensure parent profile then create it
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

/* ───────── Telegram: поштова скринька між ботом (GitHub Actions) і застосунком ───────── */

export interface TelegramInboxItem {
  docId: string;
  updateId: number;
  text?: string;
  caption?: string;
  fileName?: string;
  documentText?: string;
}

export async function fetchTelegramInbox(user: User): Promise<TelegramInboxItem[]> {
  const snap = await getDocs(collection(db, 'users', user.uid, 'telegramInbox'));
  const items = snap.docs.map((d) => {
    const data = d.data() as Omit<TelegramInboxItem, 'docId'>;
    return { ...data, docId: d.id, updateId: Number(data.updateId) || 0 };
  });
  return items.sort((a, b) => a.updateId - b.updateId);
}

export async function deleteTelegramInboxItem(user: User, docId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', user.uid, 'telegramInbox', docId));
}

/** Ставить повідомлення в чергу — його надішле GitHub Actions (там зберігається токен бота). */
export async function enqueueTelegramMessage(user: User, text: string): Promise<void> {
  await addDoc(collection(db, 'users', user.uid, 'telegramOutbox'), {
    text: text.slice(0, 3900),
    createdAt: serverTimestamp(),
  });
}
