# Security Specification — Bandeira Porcelanas

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Public Catalog Read / Admin-Only Mutation**: `categories`, `products`, and `settings` contain zero PII and are publicly readable, but only verified administrators (`email_verified == true` matching `projetopfpqpf@gmail.com` or existing `/admins/{uid}`) may create, update, or delete them.
3. **PII Isolation on `quoteRequests`**: `quoteRequests` contains customer PII (`customerName`, `customerPhone`, `city`, `neighborhood`). Public visitors may ONLY `create` a new quote request with initial status `'novo'` and server timestamp `request.time`. Public visitors cannot `get`, `list`, `update`, or `delete` any quote request. Only verified administrators can read, list, update status, or delete quote requests.
4. **Strict Field Allowlisting & Type/Size Guards**: Every `create` and `update` uses `isValid[Entity](incoming())` checking `keys().hasAll(...)` and `keys().hasOnly(...)`, exact types, numeric ranges, bounded array sizes, and string `.size()` limits.
5. **Path ID Hardening**: Single-document operations validate `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars).

## 2. The "Dirty Dozen" Payloads Blocked by Rules
1. Non-admin attempting to create a product in `/products/evil`.
2. Non-admin attempting to update product price to `0.01` in `/products/porcelana-oval-8x10`.
3. Non-admin injecting a shadow field (`isAdmin: true`) into `/categories/fotos-em-porcelana`.
4. Unauthenticated user attempting `list` or `get` on `/quoteRequests` (PII scraping).
5. Unauthenticated user attempting to create a quote request with `status: "concluido"` instead of `"novo"`.
6. Unauthenticated user forging `createdAt` timestamp on `/quoteRequests` instead of `request.time`.
7. Attacker injecting > 1000 chars into `generalNotes` or `customerName` (resource exhaustion).
8. Attacker injecting > 30 items into `quoteRequests.items` or > 10 into `uploadedPhotos`.
9. Unverified email spoofing admin email (`email_verified: false`).
10. Non-admin trying to self-register in `/admins/{uid}` with `role: "admin"`.
11. Oversized document ID (`> 128` chars or invalid characters like `..`).
12. Non-admin attempting to alter `/settings/company` WhatsApp number to hijack leads.
