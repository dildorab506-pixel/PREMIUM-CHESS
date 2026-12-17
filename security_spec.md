# Security Specification — PREMIUM CHESS Firestore

## 1. Data Invariants
1. Every document under `/users/{userId}` belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. Personally Identifiable Information (`email`) is isolated inside `/users/{userId}/private/info` and is never stored on `/users/{userId}` or `/users/{userId}/matches/{matchId}`.
3. `users/{userId}/private/{docId}` and `users/{userId}/matches/{matchId}` cannot be created unless the parent `/users/{userId}` profile already exists (`exists(...)` Master Gate).
4. Immutable ownership & temporal invariants: `uid` and `createdAt` can never change after creation, and `createdAt`/`updatedAt` must equal `request.time`.
5. No collection allows unauthenticated access or unrestricted `allow list` scraping across users.

## 2. "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Identity Spoofing on Profile Create**: User `alice` writes `/users/alice` with `uid: "bob"`.
2. **Cross-User Profile Overwrite**: User `alice` writes `/users/bob` with `uid: "alice"`.
3. **Ghost / Shadow Field Injection**: User `alice` creates `/users/alice` with extra key `isAdmin: true`.
4. **PII Leak in Public Profile**: User `alice` creates `/users/alice` containing `email: "a@b.com"`.
5. **Unverified Email Write**: Token has `email_verified: false` attempting any create/update.
6. **Fake Client Timestamp**: Client supplies `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` (`request.time`).
7. **Immutable `createdAt` Tamper on Update**: User `alice` updates `/users/alice` while modifying `createdAt`.
8. **ELO Overflow / Poisoning**: User `alice` updates `elo: 999999` or `elo: "hacked"`.
9. **Path ID Poisoning**: User writes `/users/alice/matches/` with a 200-char ID or invalid characters `bad$id`.
10. **PII Cross-User Read**: User `alice` attempts `get` on `/users/bob/private/info`.
11. **Orphaned Match Creation**: User writes `/users/alice/matches/m1` before `/users/alice` exists.
12. **Blanket List Scraping**: User `alice` queries `/users` or `/users/bob/matches` without ownership match.
