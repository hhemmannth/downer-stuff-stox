# Version 37 (10 Dec 2026): side panels, mood aurora, new live logo

## What changed
- **Side panels on wide screens (1500 px and up).** They follow the page you are on. Below 1500 px, on laptops and phones, nothing changes.
  - **Left panel**
    - Today's two-trade ring (0/2, 1/2, 2/2). At 2/2, or after two losses, it turns red, dims the rest of the panel and says the day is done.
    - A 24-hour market clock in IST. It counts down to the NSE open or close and shows Tokyo, London and New York. On Gold it counts down to the London and New York opens.
    - A 5-point checklist for before you trade, with time frames for the page: 1D/1H on Swing, 15m/5m on Options and Intraday. Ticks reset each day.
    - Quick links.
  - **Right panel**
    - The next best A+ setup for that page: entry, stop and R:R, plus a small ladder with only the key levels. Held-back setups (WATCH, dropped) are left out.
    - Your performance curve for that segment: this month's P&L, win rate, average R, streak and goal bar.
    - Market and events: Nifty, Bank Nifty and VIX, Nifty 500 breadth, and the next high-impact event with a countdown. On Gold it shows XAU/USD, the session, gold trades and the feed.
    - Journal pages show your performance first, then today's trades. Market pages show market and events first.
- **"I took this" and "+ Trade"** now ask for the 5 checks first, and warn you when your two trades are used up. Tap again within 8 seconds to go through anyway, for example to log an earlier trade. This only happens while the panels are on screen.
- **Mood aurora.** A very faint tint and a slow candle rain sit in the margins only: green when Nifty is up, red when it is down. On Gold it follows the gold chart, and on journal pages it follows your P&L for the day. It is still in calm mode and with reduced motion.
- **New live logo.** The extruded metal "DS" sits on a glass tile and tilts towards your mouse. It spins once when you hover.
  - An orbit around it takes the market's colour, speeds up on busy days and pulses when fresh data arrives.
  - It runs on a canvas and pauses when the tab is hidden.
  - It shows a still frame in calm mode.
- **Hide panels** is at the bottom of the left panel. The **Panels** button, bottom left, brings them back.

## Not changed
Your strategy, scores, hold-backs, rules, P&L maths, API keys, the 3D models inside the pages, and the phone layout.

## Data note
There are no index sparklines, and no DXY or US 10-year figures, because the scanner data does not include those series. Nothing is made up.

## Checks run
- Full suite: 37/37 (`python run_tests.py`).
  - `test_ui_pages.py` now also opens every page at 1920 and 1536 px. It checks that both panels are present and never overlap the page, and that the logo canvas is drawn.
- Browser scripts: 30/30 for the panels. They cover:
  - the checklist and the "I took this" gate;
  - the page-aware content;
  - hiding and showing the panels;
  - the 1499 and 1500 px edges;
  - calm mode;
  - 1366 and 390 px;
  - no console errors.
- The earlier browser scripts all still pass, except one known test-data date in the "trade of the week" check.

Not seen yet: your own screen and browser.

## Install
1. Upload these files to `main`, keeping the folders:
   - `site/js/rails.js` (new)
   - `site/js/core.js`, `site/js/ux.js`
   - `site/app.css`, `site/index.html`, `site/sw.js`
   - `test_ui_pages.py`, `CHANGES_V37_SIDE_PANELS.md`
2. Wait for ci to go green.
3. Run **scan**.
4. Hard refresh (Ctrl+Shift+R). Every `?v=` should read 37.
