# Version 38 (10 Dec 2026): overlap fixes, sharper type, calmer side panels, smooth page changes

## Bugs fixed
- **Drop-down menus opened underneath the side panels.** This is the problem in your Settings screenshot. The panels now sit under the top bar, so every menu opens on top. A test now opens all 7 menus at 1536, 1600 and 1920 px and checks that every item can be clicked.
- **Glossary words floated over other lines.** For example, "EMA" sat on top of the trade-plan text on the Trade page. The glossary hint shared a class name with the sign-in avatar's glasses, which are absolutely positioned. It has been renamed. This bug was there before version 37.
- **Flashing when you change pages or when data arrives.** There were three causes:
  - The side panels redrew every card on every render.
  - Data arriving within 1.5 s of opening a page made the 3D models fade in a second time.
  - Two page animations (a fade from blank and a slide) ran on top of each other.

  The fixes for each:
  - The panels now replace only a card whose content changed.
  - The 3D models fade in only when you open a page.
  - Page changes cross-fade from the old page to the new one with View Transitions (Chrome and Edge). Other browsers get a short fade that never starts from blank.
  - A re-render of the same page replays no entry animations.

## Look
- **Text font:** Inter, which is sharper on Windows and at small sizes, replaces IBM Plex Sans. Headings and big figures keep Archivo, and numbers use tabular figures.
- **Calmer side panels:** three cards on each side, with larger text (12.5 to 13 px), more space, figures in one tidy row, and no boxes inside boxes.
  - Left: Today (the ring), the market clock with four session chips instead of four rows, and the checklist, which folds into one line until you open it.
  - Right: the next A+ setup, performance, and market plus events. The quick links are gone, because the top menu already has them.
  - On the setup card, level labels no longer sit on top of each other when two levels are close.
  - The bottom of each panel fades out instead of being cut off.

## Checks run
- Full suite: 37/37. `test_ui_pages.py` now opens every page at 1920 and 1536 px, with 3 cards per side, and checks that nothing overlaps the page.
- An overlap scan of 25 pages at 1600, 1920, 1280 and 390 px: no overlapping text. The one hit was clipped text on the phone Swing tiles, which do not actually overlap.
- New layout checks: 82/82. They cover nothing spilling out, the menus over the panels, no panel card redrawn on a same-page re-render, and the cross-fade.
- Panel behaviour: 30/30.
- The earlier browser scripts all pass. The old "trade of the week" test date is fixed.
- No console errors.

Not seen yet: your own screen, Edge, or the iPhone.

## Install
1. Upload these files to `main`, keeping the folders:
   - `site/js/rails.js`, `site/js/core.js`, `site/js/ux.js`, `site/js/ux2.js`, `site/js/charts.js`
   - `site/app.css`, `site/index.html`, `site/sw.js`
   - `test_ui_pages.py`, `CHANGES_V38_FIXES.md`
2. Wait for ci to go green.
3. Run **scan**.
4. Hard refresh (Ctrl+Shift+R). Every `?v=` should read 38.
