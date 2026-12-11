# Version 39 (11 Dec 2026): green bar bug, card footers, clock timeline, type

## Fixed
- **Green bars on scanner cards.**
  - **What was wrong:** the reward half of the thin stop/entry/target bar had turned into a tall green box.
  - **Cause:** the bar used the style name `rw`, and version 37's side-panel cards used the same name, so the bar picked up the card's padding, border and background.
  - **Fix:** every side-panel style now has its own prefix (`rcard`, `rc-`). A test now checks that every bar segment stays thin.
- **Card footers.**
  - **What was wrong:** "risk 6.3%" and "I took this" broke over two lines, and "↓ was 1H confirmed" ran past the card's edge.
  - **Fix:** the footer now sits on one line and wraps neatly when it has to, with "I took this" on the right.
  - The context dots no longer carry the word "context". Hover a dot to see "Context 2 of 3: …".
  - Cards are a little wider (330 px minimum).
- **Planned price.** The dashed underline now sits only under the number instead of across the whole column.

## Market clock, restructured
It is now a 24-hour timeline in IST:
- At the top: the countdown and its target, for example "1h 21m until NSE opens · 9:15 am". The card header shows the current IST time.
- One row each for NSE, Tokyo, London and New York. The live market is lit, and NSE is green when open.
- A "now" line through all rows, and 6 am, noon and 6 pm marks underneath.
- On Gold: London and New York rows, with their busiest opening hours shown in gold inside each session.

## Type
- Prices, levels and table numbers use Inter with tabular figures, the same family as the text, instead of the mono font.
- Small capital labels are at least 10.5 px, with lighter letter spacing (very wide spacing blurs on Windows).

## Checks run
- Full suite: 37/37.
- Overlap scan of 25 pages at 1600, 1920, 1280 and 390 px: 0 overlaps.
- Layout checks: 82/82. These now include card footers staying inside the card and the bar staying thin.
- Panel behaviour: 30/30.
- The earlier browser scripts all pass.
- No console errors.

## Install
1. Upload these files to `main`, keeping the folders:
   - `site/js/rails.js`, `site/js/scanner.js`, `site/js/ux.js`
   - `site/app.css`, `site/index.html`, `site/sw.js`
   - `test_ui_pages.py`, `CHANGES_V39_CARDS_CLOCK.md`
2. Wait for ci to go green.
3. Run **scan**.
4. Hard refresh (Ctrl+Shift+R). Every `?v=` should read 39.
