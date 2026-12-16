# ALORII design preview

- [x] Build the premium responsive storefront and editorial homepage
- [x] Add collection filtering, product details, search, and brand/care pages
- [x] Add a persistent shopping bag with quantity, subtotal, and delivery calculations
- [x] Add and inspect custom editorial and product photography
- [x] Test shopping-bag rules and verify the main browsing flow

## Supabase store database

- [x] Inspect the connected database and existing storefront without changing its design
- [x] Create the catalogue, inventory, customer, address, order, and order-item tables
- [x] Add secure customer/admin access rules and automatic profile/timestamp/inventory handling
- [x] Verify the migrated schema, security rules, and storefront build

## Admin dashboard
- [ ] Add secure login and administrator-only pages using existing Supabase roles
- [ ] Add product/category management and private image uploads
- [ ] Add stock editing, history, and low-stock warnings
- [ ] Connect published catalogue changes without altering sample prices or storefront styling
- [ ] Test validation, unauthorized access, and dashboard interactions
- [ ] Verify live administrator login, saves, uploads, and stock updates (requires owner sign-in)

## Selected security fixes
- [x] Keep product photos private and issue temporary links only for published catalogue items
- [ ] Enable leaked-password protection in Supabase Auth settings (owner dashboard action)
