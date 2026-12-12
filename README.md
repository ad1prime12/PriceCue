# PriceCue

PriceCue is a pricing advisor for independent brands. It compares equivalent pack prices, checks gross-margin targets, and lets an owner model a price change before recording a decision.

## Run in VS Code

1. Extract the ZIP. In VS Code, open the **PriceCue** folder that contains `package.json`.
2. Install Node.js **22 or newer**. Confirm with `node --version` in the VS Code terminal, then configure Supabase using the steps below.
3. Run:

   ```bash
   npm ci
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000). If Next.js prints a different port, use the address in your terminal.
5. Click **Log in**. After signing in, the workspace home points new users to **Import data** and returning users to **Pricing overview**.

For a production check, stop the development server and run `npm run build` followed by `npm start`.

## First import

1. Open **Import data** and download the three blank CSV templates if you need the column headers.
2. Fill the catalogue with your own products and add monthly sales and observed competitor prices in the other files.
3. Upload all three files. Click **Preview import** and review the first five catalogue rows and the row counts, then click **Confirm import**.
4. Open **Catalogue** to inspect market evidence and proposals. Use **Overview → Margin settings** to set your minimum gross margin.
5. Open a product with a proposal and use **What-if simulator** to model a price and record a decision.

Catalogue data and decisions are saved to the signed-in owner’s cloud workspace. Recorded decisions stay in PriceCue until you update your store.

## CSV format and pricing rules

| File | Required columns |
| --- | --- |
| Catalogue | `sku,name,variant,pack,unit,cost,price,stock` |
| Sales | `sku,month,units` |
| Market | `sku,name,variant,seller,pack,unit,price,source,date` |

Use UTF-8 comma-separated files with one header row. Wrap fields containing commas in double quotes. Amounts are in INR without currency signs. Use `g`, `kg`, `ml`, `L`, or `each` for pack units. Use `YYYY-MM` for sales months and `YYYY-MM-DD` for market observation dates. An optional market `synthetic` field accepts `true` or `false` for compatibility with existing imports. Give every listing a source URL or source label. A blank market SKU allows an exact name and variant match. A listed SKU with a conflicting name or variant appears in product evidence as uncertain.

PriceCue excludes incompatible units, uncertain matches, and listings over 30 days old from the market range. It uses the two or more fresh normalized observations and the latest three sales records to assess a market-based price change. A product above the median by over 6% with a sales decline of at least 10% can receive a lower-price proposal. A price over 6% below the median with growth of at least 10% can receive a raise halfway toward the median. Products below their margin floor get a raise to the floor. Other products stay at their current price or go to review. The rules use observed trends as signals and the simulator uses the owner's assumptions.

The smallest allowed proposal is unit cost divided by one minus the target margin, rounded up to the nearest paise. The simulator’s break-even figure is the unit count required to match the latest month’s gross profit, rounded up to a whole unit. A valid import atomically replaces the catalogue, sales, and listings for the active business workspace while retaining its decision history.

## Supabase setup

1. Create a Supabase project. In its **SQL Editor**, run `supabase/001_workspace.sql`.
2. Copy `.env.example` to `.env.local` in the PriceCue root. Fill in the public project URL and **publishable key**. Keep service-role and secret keys out of client environment variables.
3. Under **Authentication → URL Configuration**, set the site URL for your environment. Add `http://localhost:3000/auth/callback` for local development and `https://YOUR-DOMAIN/auth/callback` for your deployed environment. Match the port if using a different one.
4. Configure each provider before enabling it in `.env.local`.

   | Method | Setup |
   | --- | --- |
   | Email sign-in link | Enable Email. PriceCue sends the default email sign-in link. Configure an SMTP provider for sending to users outside the Supabase project team. Keep `NEXT_PUBLIC_ENABLE_EMAIL=true`. |
   | Google | Enable the Google provider and enter its OAuth client ID and secret in Supabase. Add Supabase’s provider callback URL in Google’s OAuth console. Set `NEXT_PUBLIC_ENABLE_GOOGLE=true`. |
   | Apple | Enable Apple in Supabase and use the Apple Services ID and provider credentials. Register the Supabase callback in Apple’s setup. Set `NEXT_PUBLIC_ENABLE_APPLE=true`. |
   | Phone OTP | Enable Phone and configure a supported SMS provider in Supabase. Enter numbers in international format. Set `NEXT_PUBLIC_ENABLE_PHONE=true`. |

5. Restart the development server after changing environment variables. Rebuild if deploying. Log in, import data, reload, and confirm that your catalogue and decisions persist. To check isolation against your live project, sign in as two owners in separate browser profiles, import into only one, and confirm the other receives no rows for the first owner through the PostgREST endpoint. Attempting an insert with the first owner's ID under the second account should be rejected by RLS.

The cloud workspace is a versioned JSONB snapshot in Postgres. The Next.js API authenticates each cloud request, revalidates writes, recomputes proposals at decision time, and uses version checks to prevent an older tab from overwriting newer data. Row Level Security scopes direct database API access to the authenticated owner.

Supabase setup references: [redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [email OTP](https://supabase.com/docs/reference/javascript/auth-signinwithotp), [Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google), [Apple](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple), [phone login](https://supabase.com/docs/guides/auth/phone-login), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Source map

- `app/` contains Next.js App Router pages, the cloud API, the OAuth callback, and global styles.
- `components/` contains the interactive views, Chart.js charts, and lazy Three.js hero scene.
- `lib/pricing.ts` handles CSV validation, recommendations, margin calculations, and simulation.
- `public/` contains the supplied brand asset and the mark used in navigation.
- `supabase/` contains the database migration.


## ABOUT PRICECUE
## About PriceCue

PriceCue is a pricing decision tool for small businesses. It combines product costs, sales trends, and competitor prices to recommend whether to raise, lower, or keep a price, or flag it for review. Each recommendation explains the factors behind it.

- **Market comparison** — Compare competitor prices across different pack sizes.
- **Margin guardrails** — Calculate the minimum selling price for a target gross margin.
- **What-if simulator** — See how a new price affects gross profit and how many units you'd need to sell to match your current profit.
- **Decision history and CSV exports** — Record accepted or rejected proposals and download the results.

[Open PriceCue](https://pricecue.vercel.app)


## DEMO


https://github.com/user-attachments/assets/36eeafd3-33d1-4d31-9395-421ff3771079




