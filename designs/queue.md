# Next designs

Akshay asked for a new design every Sunday (December 26, 2026). It goes live without asking them each time. The Sunday 2 PM run does this:

1. Add anything finished since last Sunday to `log` in `content.json` (newest first, one plain sentence, only numbers from that project's README).
2. `python tools/go_live.py --next` switches to the design that is waiting, checks it and sends it to GitHub. If a check fails, the old one stays.
3. Build the next design from the list below, so one is always waiting. Put it on the private preview.
4. Write in the day's log what changed.

## Rules for a design

- Facts come from `content.json` only. A design is `designs/NN-name/page.html`, `style.css` and, if needed, `page.js`. Add it to `designs.json` with `"live": null`.
- Don't change `site/map.js`, `pay.js` or `extras.js`. Older designs still use them.
- Start from one big picture made from the site's own data or Akshay's own photos. Flat colors that reach the edges. A typeface that belongs to the subject.
- Things a visitor can play with. The pay lookup stays on every design.
- Plain words, short sentences, no em dashes, sentence case. No purple gradients, no cards with a colored edge, no cream page with a serif, no spaced capital labels.
- The page must work from 360 px wide, in day and night colors (`?sky=day`, `?sky=night`), with 44 px buttons and no text under 13 px.
- Look at it yourself at 1366, 820 and 390 px before it goes on the list. `python tools/look.py <folder> preview/NN-name/index.html` finds the mechanical problems, not the ugly ones.
- Never on the site: phone number, street address, sponsorship, anything in `private-words.txt`.
- Say who an idea came from in `thanks`.

## Ideas, next first

1. **Sunday paper** (NetworkChuck's family dashboard has a front page with moving pictures). A bright national paper: blue masthead, the newest finished project as the lead story with a chart that draws itself, a snapshot box, work history as classified ads, the pay game as the puzzle.
2. **Transit map.** Jobs, school and projects are lines and stations on one Metro-style map of Washington. Tap a station to read it.
3. **Night sky.** Each job title is a star, brighter when it pays more. The skills Akshay uses are drawn as constellations.
4. **Trail guide.** One long walk down the page past Akshay's own photos, with the projects as signposts.
5. **Box scores.** The projects as a sports page: my model against the simple one, with a score for each.
