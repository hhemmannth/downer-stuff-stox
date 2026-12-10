# DownerStuff: layout changes (10 Dec 2026, asset version 36)

Your strategy, rules, indicators, hold-backs, alerts and credentials were not changed. The journal is untouched. The 3D models inside the pages are unchanged.

1. **The left sidebar is removed.** Pages now open from drop-down menus in a row under the top bar: Today, Scanner, Gold, Journal, Backtest lab, Context, You.
   - Desktop: a menu opens on hover or click, and closes with Escape or a click outside. The arrow keys move through it.
   - The current page has a tick, and its menu is underlined.
   - Intraday and journal counts still show.
   - Phones keep the bottom tab bar and the More sheet.
   - The page now uses the full width.
2. **Scroll bars are hidden everywhere.** Scrolling with the mouse wheel, trackpad, touch and keys still works.
3. **Updated / Market open / Synced are now one small box at the right of the top bar.** Text is 11 px and the box is 28 px tall. On small phones it shows only the dots and "Synced".
4. **The DownerStuff brand is a live 3D model.**
   - A glass cube turns every few seconds, showing DS, candles, a chart and a journal.
   - Under the name, a 3D prism turns through SCANNER → JOURNAL → ANALYTICS, and the name has a soft shine.
   - The cube tilts toward your mouse.
   - It stops in calm mode and when the device asks for reduced motion.
   - It uses CSS only (no WebGL), so it costs very little battery.
5. **Error check**
   - Full suite: `python run_tests.py`, ALL GOOD, 37/37.
   - The page test now also checks the new layout on desktop and phone, in light and dark: no sidebar, menus on desktop, tabs on phones, no scroll bar taking space, the status box, and the 3D brand.
   - Separate browser checks were re-run for the charts, journal, sync, health, menus and phone layouts. They pass, except a test-only "trade of the week" date fixture; the app itself is fine.
   - **Found and fixed during the check:** the first cube used class names that the swing cards and the glass shapes already use. That broke the "I took this" button. The cube now has its own names.
   - **Also fixed:** a test whose sample gold data had a September date. That date fell outside the 60-day window this month, so the CI run would have failed from December even without these changes.

**Not checked:** how it looks on your iPhone and in your real browser.

## Install
1. Upload the files into the main branch, keeping the folders (`site/`, `site/js/`).
2. Wait for **ci** to go green, then run **scan**.
3. Hard refresh (Cmd+Shift+R). Every `?v=` should be 36.
