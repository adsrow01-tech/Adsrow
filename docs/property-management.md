# Property management

The existing Supabase Auth provider and public.is_current_user_admin() gate protect the dashboard. Blog posts, legacy requests, legacy screens and auth tables stay separate. The six sections use the existing /admin?page= navigation. Screen Management and Slot Management accept an id query parameter. Use page=properties&edit=new or page=properties&edit=1 for an editor.

## Isolated setup

1. Use a disposable Supabase project with Auth, Storage, btree_gist and the repository's existing admin role migration. Verify the target host and database identity before any change. Keep the inventory schema out of the Data API exposed schemas.
2. Apply the two SQL files below in order using the isolated project's SQL editor or a direct PostgreSQL connection. Each file is transactional (the seed is a single statement). For a local Supabase stack, an example with psql follows. Use a local password prompt or a protected password file.

```sh
psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -v ON_ERROR_STOP=1 -f supabase/migrations/202612290001_property_management.sql
psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -v ON_ERROR_STOP=1 -f supabase/migrations/202612290002_property_seed.sql
```

3. Verify the private property-images bucket, WebP policy, 3 MiB upload limit, and all Storage policies on that project. Existing broad permissive policies can also grant access. The seven supplied images remain local WebP files. Uploaded files use opaque unique keys and one-hour signed URLs. A client decodes, checks and re-encodes JPEG, PNG and WebP files. Storage enforces uploader role, filename, MIME and size. Removing a reference keeps the original object. Review unreferenced objects before any cleanup. Do not delete media referenced by backups or drafts.
4. Use the existing process to assign a verified test admin in public.admin_users. Check signed-out, non-admin and admin sessions. Verify a real upload and replacement, thumbnails, anonymous access to published images and denial for draft media. Previously issued signed links can remain usable until expiry.
5. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for this isolated project. Build with VITE_MARKET_DATABASE=true for database-backed discovery, pricing and enquiry capture. Never put privileged keys in VITE variables. The default build preserves the previous catalog and WhatsApp-only mode until the database is ready. The flag is a one-time rollout setting. With the flag enabled, failed reads disable purchasing. Refresh runs on mount, tab focus and every 30 seconds. The admin uses Refresh and reloads after saves.
6. Check the verified screen roster before accepting bookings. Seed identifiers such as 1-1 are placeholders. Check each physical identifier, playback, existing reservations and maintenance, then mark verified screens operational. Unverified inventory allows enquiries and prevents confirmation. Do not mark screens operational before importing outstanding commitments. Avoid changing established slugs without a redirect plan.

## Operations

Property documents own ordered photos, SEO, prices, reach and individual screen configuration. The first photo is primary. Screen identifiers are unique within the property. Permanent blocking is per screen. Screen changes that would invalidate an assigned slot or change the included roster are prevented while a current or future booking would be affected. Unassigned positions may still be blocked. Resolve affected bookings first.

Enquiries and bookings use inventory.orders with inventory.items price and screen snapshots. Enquiries are idempotent by token and throttled per submitted phone. Introduce gateway abuse protection before high-volume public use. There is no payment gateway. Record actual receipts and refunds as signed ledger entries. No discounts are applied. Payment status follows the ledger. Confirmed orders progress through Scheduled, Active and Completed according to Asia/Kolkata dates. The admin history panel uses the latest 200 activity entries across the dashboard. Full history remains in the database.

The property row is locked in deterministic order. Confirmation checks the current price and screen count, selects one free slot per included screen for the entire interval and writes exclusion-constrained ranges. The end date displayed is inclusive. Each campaign reserves [start, start + days). Two properties may have different durations. Advertiser overlap is constrained by phone and normalized company name (contact name when absent). This cannot resolve alternate identities. Cancellation releases today and future dates, retaining original dates, allocations and audit history. Pending orders never reserve. The public catalog shows availability for a campaign beginning today. Enquiries can request a start date. Final validation runs on confirmation.

Analytics uses current roster information, confirmed campaigns overlapping the chosen interval, transaction dates for receipts, and month of campaign start for monthly values. Cancellation excludes that campaign from confirmed totals. These measures are operational reports, not historical accounting statements or verified impressions. The admin fetches a single protected snapshot and paginates properties locally. Move heavy reports and pagination server-side before substantial growth.

## SEO and release

Existing nine paths retain their static documents and public sitemap entries. New database-only slugs use /properties/?property=slug so Hostinger can serve a real document without a rewrite. Live React updates metadata and schema. Static HTML, social previews and sitemap files cannot change from database writes alone. A dynamic renderer and sitemap endpoint or a later approved static refresh are needed for up-to-date non-JavaScript crawlers. Archived items can remain in old static HTML. Never publish confidential information to public pages. No hosting or workflow changes are included.

Before any approved rollout, back up the target database and bucket separately, rehearse restoration on an isolated clone and verify the exact migration history. Apply only reviewed outstanding migrations. Do not blindly rerun the seed on an existing populated site. It skips existing IDs but can restore previously deleted seed IDs. The first rollout needs a database migration and frontend build. Routine admin edits require neither.

## Rollback

For a failed SQL transaction, roll it back in the same session. After a successful migration, pause admin writes and enquiry intake, preserve new bookings, payment entries, enquiries and images, and retain a timestamped export. Prefer rolling the frontend back to the previous tested artifact and leaving the isolated inventory tables intact. The legacy build can show stale prices, so suspend campaign intake during reconciliation. Revoke execute on the three marketplace RPCs from anon and authenticated if the integration must be isolated. In a disposable environment, discard the test database. For a populated target, restore the verified pre-change backup into a separate instance and reconcile intervening records before an approved cutover. Do not drop the shared extension, Auth, Storage or the existing admin tables.

## Repeatable tests

Run node scripts/test-market.mjs and npm run build. The existing browser suites use externally installed Playwright and Chromium. The integration harness uses a disposable local PostgreSQL server on 127.0.0.1:55487 with a localtest superuser, PG_TEST_PASSWORD_FILE and PG_TEST_DRIVER pointing to an external pg installation. It creates and drops its own database and creates cluster roles anon and authenticated if missing. Use a disposable cluster only. Run node scripts/test-market-db.mjs. The harness uses stand-ins for auth.uid, is_current_user_admin and storage metadata. It tests the real SQL and concurrent transactions.

For the isolated browser test, build with VITE_MARKET_DATABASE=true, VITE_SUPABASE_URL=http://127.0.0.1:54549 and a non-secret VITE_SUPABASE_ANON_KEY test value. Serve dist with node scripts/preview-hostinger.mjs --port 4318. Set PLAYWRIGHT_CORE, CHROMIUM_PATH and ADMIN_PROOF (screenshot directory), then run node scripts/test-market-db.mjs again. Browser requests are intercepted locally. Auth sessions and Storage responses are simulated. The RPC calls use the isolated database inside a rolled-back test transaction. Never deploy this fixture build. Rebuild normally afterwards.
