# Next designs

Akshay asked for a new design every Sunday (December 26, 2026). It goes live without asking them each time. The Sunday 2 PM run does this:

1. Add anything finished since last Sunday to `log` in `content.json` (newest first, one plain sentence, only numbers from that project's README).
2. `python tools/go_live.py --next` switches to the design that is waiting, checks it and sends it to GitHub. If a check fails, the old one stays.
3. Build the next design from the list below, so one is always waiting. Cross its idea off here.
4. `python preview.py <next Sunday, YYYY-MM-DD>` writes the live design and the waiting one into the private preview folder and lists the files to upload.
5. Write in the day's log what changed.

## Rules for a design

- Facts come from `content.json` only. A design is `designs/NN-name/page.html`, `style.css` and, if needed, `page.js`. Add it to `designs.json` with `"live": null`, `profile` (one or two sentences for the GitHub profile, under its picture) and `picture` (what that picture shows, for people who can't see it).
- Don't change `site/map.js`, `pay.js` or `extras.js`. Older designs still use them.
- Start from one big picture made from the site's own data or Akshay's own photos. Flat colors that reach the edges. A typeface that belongs to the subject.
- Things a visitor can play with. The pay lookup stays on every design.
- Plain words, short sentences, no em dashes, sentence case. No purple gradients, no cards with a colored edge, no cream page with a serif, no spaced capital labels.
- The page must work from 360 px wide, in day and night colors (`?sky=day`, `?sky=night`), with 44 px buttons and no text under 13 px.
- Every list has to work with any number of items. A new project goes on the site almost every day, so try the design with three projects more than there are now.
- Before it goes on the list, look for the signs of a page nobody designed: three equal cards in a row, a badge above the headline, an icon in a colored circle, everything centered, everything with the same rounded corners, a gradient behind big text, a "Get started" button that leads nowhere. If you find two, change the layout.
- Check the small states too: keyboard focus you can see, text contrast, an empty search, a slow connection, reduced motion.
- For movement, plain CSS first. If a design needs more, GSAP, Motion and anime.js came up in Akshay's saved reels: read the license, and keep a copy in the site instead of loading it from somebody else's server.
- Fonts too: add the new one to `tools/get_fonts.py`, run it, and link `fonts/fonts.css`. On December 27 Google's font server stalled, and the page and the checks waited for it.
- Look at it yourself at 1366, 820 and 390 px before it goes on the list. `python tools/look.py <folder> preview/NN-name/index.html` finds the mechanical problems, not the ugly ones.
- Never on the site: phone number, street address, sponsorship, anything in `private-words.txt`. That goes for the resume PDF too: `site/assets/Akshay_Resume.pdf` is the base resume without the phone number.
- Say who an idea came from in `thanks`.

## What the shared scripts look for

Load `pay-data.js`, `map-data.js`, `map.js`, `pay.js` and `extras.js`, in that order. `map.js` has to load even without a map, because the lookup uses its `titleName`.

- The pay lookup needs `#title`, `#matches`, `#finder`, `#plot`, `#axis`, `#scale`, `#places`, `#employers`, `#any`, `.answer`, `.more` and `.try button`.
- The map needs `#board`. Leave that out and `map.js` stops quietly.
- `extras.js` uses these if they are there: `#clock`, `#days[data-start]`, `#air`, `#sky`, `#trail`, `#game` (two buttons and a paragraph; the winner gets the class `win`), and `#pad` with `#send[data-to]`, `#wipe` and `#padnote`.
- `go_live.py` takes the profile picture and the share card from the top of the page, so the first screen has to work without a click. Anything that moves goes inside `data-moves`, so `look.py` doesn't call it overlapping text.

## Ideas, next first

Done: the map (the first one) and the Sunday paper (goes live January 3, 2027).

1. **Transit map.** Jobs, school and projects are lines and stations on one Metro-style map of Washington. Tap a station to read it.
2. **Night sky.** Each job title is a star, brighter when it pays more. The skills Akshay uses are drawn as constellations.
3. **Trail guide.** One long walk down the page past Akshay's own photos, with the projects as signposts.
4. **Box scores.** The projects as a sports page: my model against the simple one, with a score for each.
