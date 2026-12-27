# Deployment checklist

The app is built and tested in GitHub Actions, but it is not yet hosted at a public website URL.

## Vercel deployment

1. Connect the GitHub repository `Daniel1122-maker/Sale-inventory-` to Vercel.
2. Select the `main` branch.
3. Framework preset: **Vite**.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Add these Production and Preview environment variables:
   - `VITE_SUPABASE_URL=https://qqbixkbgryrdytqznyug.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY=[the project's publishable key]`
7. Deploy and open the resulting Vercel URL.

Only use the Supabase publishable key in browser environment variables. Never add the Supabase secret/service-role key to Vercel's `VITE_*` variables or GitHub.

## Supabase Auth configuration

After the first deployment:

1. Open Supabase Dashboard → Authentication → URL Configuration.
2. Set the Site URL to the deployed website URL.
3. Add the deployed URL and its password-reset/invitation callback paths to Redirect URLs.
4. Configure custom SMTP/email delivery so staff invitations and password recovery emails reach all staff.
5. Open Authentication → Settings → Password Security and enable Leaked Password Protection.

## Go-live tests

Before processing real customer sales:

- Sign in as the owner and add real categories, suppliers and products.
- Set accurate selling and cost prices, opening stock and reorder levels.
- Invite one test cashier and one test supervisor.
- Verify a cash sale, transfer pending/confirmation, POS rejection, basket-removal approval, cash drawer close, refund payout and stock movement.
- Confirm a cashier cannot see any other cashier's sale history, product costs, gross profit or management pages.
- Physically reconcile the drawer and verify receipt printing on the checkout device.

The current app deliberately requires manual supervisor verification for bank transfers and POS payments. It does not yet connect to bank or terminal provider APIs.
