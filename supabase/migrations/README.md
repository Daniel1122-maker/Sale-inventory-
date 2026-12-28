# Supabase migration history

The live Supabase project is `qqbixkbgryrdytqznyug`. Its migration ledger currently contains:

- `20261227171707_initial_supermarket_schema`
- `20261227171727_tighten_policies_and_index_foreign_keys`
- `20261227171736_remove_duplicate_product_index`
- `20261227175038_protect_product_cost_data`
- `20261227175144_restrict_historical_cost_columns`
- `20261227175448_secure_checkout_and_cashier_workflows`
- `20261227175519_management_inventory_reports_refunds_rpcs`
- `20261227175542_audit_trails_realtime_and_policy_fixes`
- `20261227175604_move_privileged_logic_to_private_schema`
- `20261227175957_limit_profit_reports_to_owner_and_manager`
- `20261227180021_expire_abandoned_stock_reservations`
- `20261227180030_fix_reservation_expiry_locking`
- `20261227180035_harden_expiry_cleanup_and_open_cart`
- `20261227180108_correct_uuid_reservation_expiry_lock`
- `20261227180300_auto_assign_checkout_devices`
- `20261227180311_require_refund_payout_evidence`
- `20261227180422_preserve_removed_cart_items_for_audit`
- `20261227180810_reconcile_cash_refunds_in_drawer_sessions`
- `20261227181029_report_net_revenue_after_refunds`
- `20261227181137_calculate_cash_basis_net_revenue_and_daily_reports`
- `20261227181447_restrict_inventory_visibility_to_management`
- `20261227182100_complete_all_payment_methods_immediately`

The database was provisioned and migrated directly in the linked Supabase project during implementation. The original SQL migration bodies have not yet been exported into this repository. **Do not run `supabase db reset` or attempt to recreate production from this folder.** Before creating a fresh Supabase project or changing the migration workflow, link the Supabase CLI to the project and pull the remote schema/migration history into version-controlled SQL files.

`src/lib/database.types.ts` is generated from the current live schema and should be regenerated whenever database tables, columns, enums or RPC signatures change.

- `20261228060000_cashier_cart_quantity_controls`
