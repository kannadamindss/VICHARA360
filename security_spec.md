# VICHARA360 Security Specification

## 1. Data Invariants
1. Default-deny catch-all at the root blocks every undefined collection path.
2. Only verified admins (bootstrapped email `k688142@gmail.com` with `email_verified == true`, or listed in `/admins/{uid}` with `email_verified == true`) may create, edit, or delete editorial content, categories, breaking news, ads, media, settings, and backup logs.
3. Public readers can only read `articles` where `status == 'published'`, `breakingNews` where `active == true`, `ads` where `active == true`, `categories`, and `siteSettings/public`. Drafts and scheduled articles remain invisible to non-admins even on direct `list` queries.
4. Article categories are strictly locked to the 10 approved Kannada news sections (`karnataka`, `politics`, `cinema`, `sports`, `technology`, `agriculture`, `education`, `employment`, `business`, `health`).
5. User PII (`users/{userId}`) is readable and writable strictly by the owning UID or verified admin. Self-assigned privilege fields (`role`, `isAdmin`) are forbidden on user profiles.
6. Every document write validates `request.time` for `createdAt`/`updatedAt`, strict key allowlists (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update), `isValidId()` on path variables, and bounded string/list lengths.
7. Uploaded images in `/api/media/upload` require a valid Firebase ID token belonging to a verified admin email, magic-byte MIME validation (JPEG/PNG/WebP only), 2MB max size, UUID filenames, and strict `path.resolve` + `path.sep` confinement inside `uploads/`.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated article creation**: Anonymous caller creates `/articles/fake-1` -> DENIED.
2. **Email spoofing admin bypass**: Token with `email: "k688142@gmail.com"` and `email_verified: false` writes `/articles/spoof` -> DENIED.
3. **Draft scraping via list query**: Non-admin runs `list` on `/articles` without `status == 'published'` -> DENIED.
4. **Disallowed category injection**: Admin creates article with `category: "international"` or `"crime"` -> DENIED.
5. **Shadow field attack**: Admin creates article with extra `isVerified: true` field -> DENIED.
6. **ID poisoning**: Caller writes `/articles/` with 200-char ID or invalid characters -> DENIED.
7. **Author UID spoofing**: Admin creates article with `authorId: "someone-else"` != `request.auth.uid` -> DENIED.
8. **Timestamp forgery**: Create article with `createdAt` set to a client past timestamp instead of `request.time` -> DENIED.
9. **Array overflow poisoning**: Create article with 25 tags (> 10 max) -> DENIED.
10. **PII leak across users**: Signed-in non-admin reads `/users/otherUid` -> DENIED.
11. **Privilege escalation**: Regular user writes `/admins/{theirUid}` with `role: "super_admin"` -> DENIED.
12. **Immutable field tampering**: Admin updates article changing `createdAt` or `authorId` -> DENIED.
