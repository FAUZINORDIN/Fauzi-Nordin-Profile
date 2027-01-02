# Security Specification — Today's Reflection Admin

## Data Invariants
1. Only the single document `/reflections/current` is readable publicly via `get`; `list` queries on `/reflections` are denied to prevent scraping.
2. Only a verified administrator (`request.auth.token.email == 'info@fauzinordin.com.my'` with `email_verified == true`, or a UID present in `/admins/{uid}`) may create or update `/reflections/current`.
3. Every write must pass `isValidReflection(incoming())` matching exact key allowlists (`hasAll` + `hasOnly`), string length bounds synced with `firebase-blueprint.json`, `updatedBy == request.auth.uid`, and `updatedAt == request.time`.
4. `/reflections/current` cannot be deleted via client SDK.
5. `/admins/{adminId}` is readable only by the matching authenticated user (`request.auth.uid == adminId`) and cannot be written from client SDK.

## Dirty Dozen Payloads (Must All Fail with PERMISSION_DENIED)
1. Unauthenticated write to `/reflections/current`.
2. Non-admin authenticated user write to `/reflections/current`.
3. Admin email spoof with `email_verified: false`.
4. Shadow/ghost field injection (`isAdmin: true`) on create or update.
5. Oversized `greeting` (`> 800` chars).
6. Oversized `quote` (`> 400` chars).
7. Oversized `label` (`> 60` chars).
8. Spoofed `updatedBy` UID (`!== request.auth.uid`).
9. Client-supplied fake `updatedAt` timestamp (`!== request.time`).
10. Write to an arbitrary document ID (`/reflections/evil-id`) or poisoned ID (`> 128` chars / invalid chars).
11. Public `list` query on `/reflections`.
12. Client `write` to `/admins/{uid}` or `delete` on `/reflections/current`.
