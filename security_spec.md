# Security Specification - Woven Banaras Homepage Banners & Orders

## Data Invariants
- A banner must have a valid title, desktop image, and unique display order.
- An order must belong to a valid user and contain at least one item.
- Only admins can manage banners.
- Users can only read their own orders.
- Admins can manage all orders.

## Dirty Dozen Payloads
1. **Banner: Unauthorized Creation** - Attempting to create a banner without admin role.
2. **Banner: Shadow Update** - Attempting to inject `isAdmin: true` into a banner doc.
3. **Banner: State Poisoning** - Setting `displayOrder` to a non-numeric value.
4. **Order: Identity Spoofing** - Creating an order with `userId` of another user.
5. **Order: Outcome Shortcutting** - Updating an order status from `Pending` directly to `Delivered`.
6. **Order: Immutable Field Violation** - Attempting to change the `createdAt` timestamp of an order.
7. **Order: PII Leak** - Unauthorized user attempting to read another user's order address.
8. **Banner: Resource Exhaustion** - Injecting a 2MB string into the banner title.
9. **Order: Total Hijacking** - Creating an order with 10 items but setting total to 0.
10. **Banner: Schedule Bypass** - Setting `startDate` in the past and `endDate` in the future to force active status.
11. **Order: Terminal State Update** - Attempting to update a `Cancelled` order.
12. **Banner: ID Poisoning** - Using `/` or `..` in a banner ID.

## Test Runner
(Implicitly verified through rule structure and logic gates)
