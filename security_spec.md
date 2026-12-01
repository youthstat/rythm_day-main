# Security Specification for Firestore Rules

## Data Invariants
1. Every document in `/users/{userId}` and `/users/{userId}/appState/{stateId}` belongs strictly to the authenticated, email-verified single owner (`demianets20@gmail.com`) whose `request.auth.uid == userId`.
2. Listing (`/users` or `/users/{userId}/appState`) is completely forbidden (`allow list: if false`) so no user can enumerate or scrape documents.
3. All `userId` and `stateId` path variables must satisfy `isValidId` (`^[a-zA-Z0-9_\-]+$`, length 1..128), and `stateId` must equal `'main'`.
4. `/users/{userId}/appState/main` cannot be created without an existing parent `/users/{userId}` document (`exists(...)`).
5. `uid` and `createdAt` are immutable after creation; `createdAt`/`updatedAt` must equal `request.time`.

## Adversarial Test Cases ("Dirty Dozen")
1. Unauthenticated read/write to `/users/{uid}` -> DENIED.
2. Unverified email (`email_verified: false`) attempting create/update/get -> DENIED.
3. Different verified email (not `demianets20@gmail.com`) attempting create/update/get -> DENIED.
4. Cross-user access (`auth.uid != userId`) -> DENIED.
5. `list` query on `/users` or `/users/{uid}/appState` -> DENIED.
6. Shadow field injection (extra unknown key on create/update) -> DENIED.
7. `uid` spoofing (`incoming().uid != request.auth.uid`) -> DENIED.
8. Mutating `uid` or `createdAt` on update -> DENIED.
9. Client-forged timestamps (`updatedAt != request.time`) -> DENIED.
10. Oversized `displayName` (>120 chars) or `email` (>320 chars) -> DENIED.
11. Invalid document ID characters or oversized ID (>128 chars) or `stateId != 'main'` -> DENIED.
12. Creating `appState/main` without parent `/users/{uid}` document -> DENIED.
