# Security Specification: Inkana Borojó CMS (Firestore)

## 1. Data Invariants
1. **Singleton Config Integrity**: `/site_config/landing` is the only valid document ID in `site_config`. Public users may `get` it (read-only), never `list`, `create`, `update`, or `delete`.
2. **Admin-Only Writes & Verified Email**: All writes to `site_config`, `site_media`, and `admins` require an authenticated user whose email is verified (`request.auth.token.email_verified == true`) and who is either the bootstrapped admin (`josegregoriourdanetaguadama@gmail.com`) or listed in `/admins/{uid}`.
3. **No Oversized Blobs or Shadow Fields**: Every collection uses strict `hasAll` + `hasOnly` key allowlists, strict string length limits, and `SiteMedia.dataUrl` is bounded to `<= 600000` chars with a strict `data:image/...;base64,...` regex.
4. **Temporal & Author Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation; `createdAt` is immutable on update; `updatedByUid` must equal `request.auth.uid`.
5. **No Self-Promotion**: Regular users cannot create or update `/admins/{uid}` documents.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Config Write**: Anonymous user attempts `setDoc('/site_config/landing', validConfig)` -> DENIED.
2. **Non-Admin Signed-In Write**: Verified Google user with non-admin email attempts `updateDoc('/site_config/landing', ...)` -> DENIED.
3. **Unverified Admin Email Spoof**: User with `email == 'josegregoriourdanetaguadama@gmail.com'` and `email_verified == false` attempts write -> DENIED.
4. **Shadow Field Injection**: Admin sends `{ ...validConfig, isVerified: true }` -> DENIED (`hasOnly` check).
5. **Arbitrary Config ID Poisoning**: Admin attempts `setDoc('/site_config/other_id', validConfig)` -> DENIED (`configId == 'landing'`).
6. **Oversized Media Payload (> 600KB)**: Admin sends `site_media/hero` with a 900KB `dataUrl` -> DENIED (`dataUrl.size() <= 600000`).
7. **Malicious SVG/HTML Data URI in Media**: Admin sends `dataUrl: "data:text/html;base64,..."` -> DENIED (`matches('^data:image/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$')`).
8. **Invalid Media Slot**: Admin sends `setDoc('/site_media/arbitrary_slot', validMedia)` -> DENIED (`isValidMediaSlot`).
9. **Client Timestamp Forgery**: Admin sends `updatedAt: new Date(0)` instead of `serverTimestamp()` -> DENIED (`updatedAt == request.time`).
10. **Immutable `createdAt` Tampering**: Admin attempts to overwrite `createdAt` during `update` -> DENIED (`incoming().createdAt == existing().createdAt`).
11. **Self-Promotion in `/admins`**: Non-admin user attempts `setDoc('/admins/' + uid, { uid, role: 'admin', ... })` -> DENIED.
12. **Blanket Collection Scraping on `site_config`**: Anonymous user attempts `getDocs(collection(db, 'site_config'))` -> DENIED (no `allow list` on `site_config`).
