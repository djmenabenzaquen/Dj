# Security Specification — Menahem Pro Dj Programs

## 1. Data Invariants
1. No document in `/users/{uid}` can self-assign `role: "admin"` or `quotaLimitGb > 500` unless the requester is already an authoritative admin in `/admins/{uid}` or the verified bootstrap primary admin `djmenabenzaquen@gmail.com` (`email_verified == true`).
2. Private PII (`/users/{uid}/private/{docId}`) is readable and writable exclusively by the owner (`uid == request.auth.uid`) or a verified admin.
3. All `ingresos` documents must match `request.auth.uid`, enforce `createdAt == request.time`, and restrict string lengths and enum values.
4. All document IDs (`uid`, `trackId`, `chatId`, `inviteId`, `entryId`, `docId`) must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
5. No client may inject unallowed shadow keys or exceed bounded array sizes (`hotCues <= 8`, `messages <= 50`).

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/users/u1`**: Missing `request.auth`.
2. **Self-promotion create on `/users/u1`**: `{ role: "admin", quotaLimitGb: 2048 }` by non-admin.
3. **Shadow field on `/users/u1`**: Adding `isSuperAdmin: true` outside `hasOnly(...)`.
4. **PII leak read on `/users/u2/private/profile`** by `u1`: Non-owner, non-admin.
5. **Email spoofing as primary admin**: `email: "djmenabenzaquen@gmail.com"` with `email_verified: false`.
6. **Underage PII write**: `{ age: 7 }` (`< 10`) in `/users/u1/private/profile`.
7. **Cross-owner track write**: Creating `/users/u1/libraryTracks/t1` with `ownerUid: "u2"`.
8. **Unbounded array poisoning**: `hotCues` array with 25 items (`> 8`).
9. **ID poisoning**: Document ID `"../../etc/passwd"` or 200-char junk string.
10. **Fake timestamp**: Creating `/ingresos/i1` with client-forged `createdAt` (`!= request.time`).
11. **Non-admin list scrape on `/ingresos`**: Querying `/ingresos` without `uid == request.auth.uid` filter as regular user.
12. **Non-admin system notice write**: Writing `/system/updates` as non-admin.
