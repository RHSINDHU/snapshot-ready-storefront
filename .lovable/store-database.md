# ALORII store database

The connected Supabase database now has a store schema. The storefront is intentionally unchanged and continues to use `src/data/products.ts` and its preview shopping bag; no database-backed sign-in, administration, or checkout UI was added.

## Relationships

```text
categories -> products -> product_variants
                  |            |
                  +-> inventory -> inventory_adjustments

auth.users -> profiles -> customer_addresses
      |           |
      +-> user_roles
                  |
profiles ------> orders -> order_items
                              |
                     optional products / variants
```

## Data conventions

- Prices use fixed decimal amounts and CAD/USD currencies. No GBP preview prices were converted, imported, or relabelled.
- Product weight is stored in grams. Images are arrays of URLs; no new media was uploaded or published.
- Product and variant stock records each synchronize their corresponding inventory row in both directions. These are separate stock pools, not an automatically calculated aggregate.
- Every initial inventory record and stock change creates a read-only browser adjustment-history entry. Low-stock thresholds are stored; sending notifications is not connected.
- Private profiles contain name, email, and phone. The signup trigger creates the profile and customer role; no automatic admin role is granted. The first admin must be assigned by a trusted operator after an account exists.
- Customers may update their name and phone, but the profile email is not browser-editable. Email synchronization after an Auth email change is not implemented.
- Addresses support Canada/USA, with at most one default address per customer. Changing the default requires clearing the old default before setting the new one, ideally in a future transaction-backed server function.
- Orders have pending/processing/shipped/delivered/cancelled states and pending/paid/failed/partially_refunded/refunded payment states. Totals must equal subtotal minus discount plus shipping and tax. Order-item totals must equal quantity times unit price.
- Purchased names, SKU, size, colour, and prices are snapshots. Checkout must calculate authoritative item prices, taxes, shipping, and aggregate subtotal, reserve stock transactionally, and verify payment before marking an order paid. No payment or stock-reservation integration was added.

## Access and verification

- Visitors can read active categories, published products, and variants belonging to published products.
- Customers can read their own profile, roles, orders and order items, and manage their own addresses.
- Admins manage catalogue, inventory, roles, and orders. Only a trusted server or operator can bootstrap the first admin role.
- The role helper uses caller permissions. Keep the roles table read policy owner-only to avoid recursion.
- All ten tables have row-level security. Table grants are explicitly restricted, including column-level profile update permissions.
- `src/test/store-database.sql` exercises live stock synchronization/history, pricing validation, order snapshots/totals/statuses, anonymous catalogue visibility, unrelated-order privacy, and denial of non-admin writes or role escalation. Test fixtures are rolled back.
- Actual signup/profile creation and positive admin-account flows have not been exercised: no real accounts were created for this schema-only request.
- The existing `rls_auto_enable` event-trigger function has pre-existing public/authenticated execution warnings. New store helpers have no remaining linter warnings.