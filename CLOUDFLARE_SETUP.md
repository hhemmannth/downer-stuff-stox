# Private, fast and free: DownerStuff on Cloudflare (16 Dec 2026)

## What you get

| | Before (GitHub Pages) | After |
|---|---|---|
| The dashboard | Public: anyone with the link can open it | Behind a Cloudflare sign-in: only your email gets in |
| Scanner data, paper trades, alert state | Public `gh-pages` branch, readable by anyone on GitHub | A **private** GitHub repo; served only to a signed-in you |
| Your journal | Supabase (private) | Unchanged |
| Journal backups | Encrypted, private repo | Unchanged |
| Speed | GitHub's CDN | Cloudflare's network. Scripts are cached for a week (each upload changes their address). Data is fresh within 15 seconds and opens offline from the phone copy. |
| Cost | Free | Free: Pages, the data function (well under 100,000 requests a day), Access (up to 50 users) and a private repo |

**What stays public: the code.** The code repo stays public. That is what keeps GitHub Actions free for the loops, which run for hours every day. The code holds no keys, because every key is a GitHub secret. What becomes private is your data.

**What doesn't change:**
- the scanner, both loops, the alerts, the backtests and the journal;
- your strategy, rules and hold-backs.

**Until you switch, nothing changes.** Every run keeps publishing to GitHub Pages until you set the `DATA_REPO` variable in Part A.

## How it works

`GitHub Actions` → publishes to **private repo `downer-stuff-data`** (branch gh-pages) → **Cloudflare function** `/data/*` (checks your sign-in, reads with a read-only token, 15 s memory) → **your browser**.
The site files come from **Cloudflare Pages**, which redeploys only when you upload new code (a few times a month, far under the 500 free deploys).

---

## Part A: the private data repo (GitHub, about 10 minutes)

Do this after 3:30 pm or at the weekend. Part A, step 5 moves publishing, so the old address stops updating until Part B is done.

1. **Create the repo.**
   - On GitHub, click **New repository**.
   - Name it `downer-stuff-data`.
   - Choose **Private**.
   - Leave it empty: no README.
2. **Create the publishing token.**
   - Go to **Settings → Developer settings → Fine-grained tokens → Generate new token**.
   - Name: `DownerStuff publish`. Expiration: 1 year. Put a reminder in your calendar.
   - Repository access: **Only select repositories → downer-stuff-data**.
   - Permissions → Repository → **Contents: Read and write**. Nothing else.
   - Copy the token.
3. **Create the read-only token for Cloudflare.**
   - Generate a second token the same way. Name: `DownerStuff Cloudflare read`.
   - Same single repo.
   - **Contents: Read-only**.
   - Copy it and keep it for Part B, step 7.
4. **Add the settings to `downer-stuff-stox`.**
   - Go to **Settings → Secrets and variables → Actions**.
   - **Variables** tab: `DATA_REPO` = `hhemmannth/downer-stuff-data`.
   - **Secrets** tab: `DATA_TOKEN` = the token from step 2.
5. **Copy your existing data across.**
   - Go to **Actions → migrate-data → Run workflow**.
   - It checks that the repo really is private, then copies everything from the public branch.
   - It should end with "Copied".

From now on every scan, loop, backtest and backup publishes to the private repo.

## Part B: Cloudflare Pages + sign-in (about 20 minutes)

6. **Create the project.**
   - In the Cloudflare dashboard, go to **Workers & Pages → Create → Pages → Upload assets** (Direct Upload).
   - Project name: `downerstuff`. The address becomes `downerstuff.pages.dev`.
   - When it asks for files, upload the `site` folder from this zip. The deploy workflow replaces it in step 10.
7. **Add the project settings.**
   - Go to **Project → Settings → Variables and Secrets** and add these for **Production**.
   - `DATA_REPO` (Text): `hhemmannth/downer-stuff-data`
   - `GH_TOKEN` (**Secret**): the read-only token from step 3
8. **Let GitHub deploy for you.**
   - In Cloudflare, go to **My Profile → API Tokens → Create Token → Custom token**.
   - Permission: **Account → Cloudflare Pages → Edit**. Copy the token.
   - Find your **Account ID** on the Workers & Pages overview page.
   - In `downer-stuff-stox`, go to **Settings → Secrets and variables → Actions** and add:
     - Secret `CLOUDFLARE_API_TOKEN`
     - Secret `CLOUDFLARE_ACCOUNT_ID`
     - Variable `CF_PAGES_PROJECT` = `downerstuff`
9. **Turn on the sign-in (Cloudflare Access).**
   - **Project → Settings → General → Enable access policy.** This protects the preview addresses.
   - **Zero Trust → Access → Applications.** Open the application that step created. Under **public hostname**, add `downerstuff.pages.dev`, so the main address is protected too.
   - **Policy.** Action **Allow** → Include → **Emails** → your email address. Login method: **One-time PIN**, which is on by default. **Session duration: 1 month**, so you are not asked every day.
   - **Copy two values:**
     - The **Application Audience (AUD) Tag**, from the application's overview.
     - Your **team name**: the part before `.cloudflareaccess.com`, under **Zero Trust → Settings**.
   - **Add them to the project.** Back in **Project → Settings → Variables and Secrets (Production)**, add `ACCESS_TEAM` = the team name and `ACCESS_AUD` = the AUD tag.

   Until `ACCESS_TEAM` and `ACCESS_AUD` are set, the data function refuses every request. That is on purpose: it never serves your data unprotected.
10. **Deploy.** Go to GitHub **Actions → deploy-cloudflare → Run workflow**. Later uploads of `site/` or `functions/` deploy by themselves.
11. **Test it.**
    - Open `https://downerstuff.pages.dev`. You should get the sign-in page; a PIN arrives by email. After signing in, the dashboard loads with data.
    - Open the same address in a **private window**. You should see the sign-in page, not the dashboard.
    - Open `https://downerstuff.pages.dev/data/swing.json` in a private window. Sign-in page again.
12. **Alerts.** In `downer-stuff-stox` → Actions variables, set `PAGE_URL` = `https://downerstuff.pages.dev/`. Alert taps now open the new address.
13. **iPhone.**
    - Delete the old Home Screen icon.
    - Open the new address in Safari and sign in.
    - Tap **Share → Add to Home Screen**.
    - If the icon comes out blank, add a second Access application for `downerstuff.pages.dev/manifest.webmanifest` and `downerstuff.pages.dev/icon-*` with a **Bypass → Everyone** policy. Those are only the app name and icon.

## Part C: close the public copy (after a day or two of everything working)

14. In `downer-stuff-stox`, go to **Settings → Pages → Source: None**. This unpublishes the old address.
15. Go to **Branches** and delete `gh-pages` in `downer-stuff-stox`. The private repo has everything.

**Going back at any time:**
1. In `downer-stuff-stox`, add an Actions variable `DATA_REPO` = `off`. Runs then publish to the public branch again.
2. Turn GitHub Pages back on.

**Done for you on 16 Dec 2026:** the Cloudflare project `downerstuff` deploys from GitHub (no API token needed; ignore steps 6, 8 and 10). Sign-in (team `downerstuff`, your email only, 30-day sessions) and the project settings are set. The workflows default to the private repo and to `https://downerstuff.pages.dev/` for alert links. Set the variables `DATA_REPO` or `SITE_URL` only to override those.

## If something is wrong

| You see | Cause and fix |
|---|---|
| A run fails with "DATA_REPO is set but the DATA_TOKEN secret is missing" | Add the `DATA_TOKEN` secret (step 4). It deliberately refuses to publish publicly instead. |
| `{"error":"Private data: Cloudflare Access is not set up yet"}` | Set `ACCESS_TEAM` and `ACCESS_AUD` (step 9), then run deploy-cloudflare again. Variables apply on the next deploy. |
| `GitHub answered 401/403: check GH_TOKEN` | The read-only token expired or has no access to `downer-stuff-data`. Make a new one (step 3) and update `GH_TOKEN`. |
| Publishing fails after a year | The fine-grained tokens expired. Renew both and update `DATA_TOKEN` and `GH_TOKEN`. |
