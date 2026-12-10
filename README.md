# Ciolisky | video editor portfolio

A single-page portfolio for a long-form YouTube editor. No framework, no build
step: three files plus the artwork.

```
index.html      markup + section structure
styles.css      the whole design system
main.js         renders the reel from one dataset, plus interactions
assets/thumbs/  15 video thumbnails (real frames from the reel)
copy/intro.md   the rewritten intro, plus the reasoning behind it
serve.js        tiny static server for local preview
verify.js       headless Chrome check (screenshots + assertions)
```

## Run it

```bash
node serve.js          # http://127.0.0.1:4173
```

Opening `index.html` directly also works. The only network dependency is Google
Fonts, and there is a system fallback stack behind it.

## What's in it

**Hero.** The claim, the numbers, and a tilted contact sheet of real frames
behind it. The headline is the thesis: *long-form edits that hold the whole hour.*

**Selected edits.** The four edits from the top of the ranking, in this order:

1. My Cruelest World Conquest
2. I Started the Ragnarok in HOI4
3. I Solved all the Problems in the Middle East with Communism
4. Conquering the World as a Cowboy Nation in HOI4 Kaiserredux

Each opens an in-page player over the page rather than navigating away.

**The edit sheet.** All 15 edits, ordered **newest to oldest**, in two views:

- **Timeline:** every edit as a segment. Hover or focus expands a segment to show
  its title, and a playhead tracks whichever one you are inspecting.
- **List:** the same 15 as rows with duration, views, and date.

**Collaboration.** The kristibbs numbers, animated on scroll, with view totals
verified against the playlist.

**How I edit.** A three-pass process, deliberately concrete instead of vague.

**Contact.** The Discord handle, plus YouTube and the playlist.

## The design idea

The page is styled as an **edit bay**: a warm near-black canvas rather than pure
black, bone-white condensed display type, and one hot signal colour (amber
`#FF6A2B`) reused for timecodes, active states, and section markers. The header
carries a scrubber rail that decodes to a running timecode as you scroll, so the
chrome reinforces the subject.

Colour is not a single hue. Warm amber leads, cyan marks a second collaborator,
and the neutrals run from near-black to bone, so the page has depth instead of a
monochrome wash.

Motion is used where it carries meaning. The timeline expands under inspection,
numbers count up once, sections reveal as they enter. All of it collapses under
`prefers-reduced-motion: reduce`.

There is no custom cursor and no em dash anywhere in the interface. Punctuation
in the copy uses commas, colons, and full stops.

## Editing the reel

All content lives in one array at the top of `main.js`, already sorted newest
first:

```js
const VIDEOS = [
  { id:'l4Yd9vW9l9E', title:'People Will Make Hearts of Iron 4 Mods About…',
    channel:'John Parker 117', secs:2810, views:16374, date:'Dec 2026',
    tag:'guest channel' },
  ...
];

const FEATURED = [
  { id:'QkhtLvemL8w', note:'A 28 minute build where the payoff earns the setup.' },
  ...
];
```

To swap in a different video: drop its thumbnail at
`assets/thumbs/<videoId>.jpg`, then change the `id` and metadata in `VIDEOS` (and
in `FEATURED` if it should be featured). The featured grid, the timeline, the
list, the player, and the totals all read from that one source, so they cannot
drift out of sync.

Order matters in two places:

- `FEATURED` controls the four featured edits, in display order.
- `VIDEOS` controls the edit sheet. It is currently newest first.

**Totals are derived, not typed.** `TOTAL_VIEWS` is computed in `main.js` and
written to `<html data-total-views>`. If you add videos, update the three
`data-count` values in `#collab` to match.

## Before publishing

1. Confirm the Discord handle `ciolly` is discoverable, or replace the link with
   an invite URL.
2. Set the real availability and turnaround wording, or remove those lines.
3. Confirm the `GMT+2 · REMOTE / WORLDWIDE` line.
4. Confirm the "How I edit" three-pass description matches how you actually work.
5. Add an `og:image` if you want link previews to use a purpose-made card. Right
   now it points at one of the thumbnails.

## Verification

`verify.js` drives headless Chrome over the DevTools protocol and asserts the
things that break silently: no em dashes in rendered text, the rename is complete,
the featured order is the requested ranking, the edit sheet is newest first in
both views, the removed elements are really gone, the player opens and closes,
images load, and there is no horizontal overflow at 1600px or 390px.

```bash
node serve.js &
node verify.js         # writes screenshots + report.json into _shots/
```

Last run: all assertions pass, 15/15 list rows, zero console errors, zero
horizontal overflow at both widths.

All text pairs clear WCAG AA on the dark canvas (paper 17.1:1, bone 11.3:1,
muted 5.6:1, amber 6.9:1, cyan 11.9:1).

Reference screenshots live in `assets/shots/`.

## Notes on the references

The reel is public on YouTube as the **"edited by me"** playlist, so as a
reference set it is honest: it shows what the work actually is (long-form
strategy gaming commentary, 20 to 56 minutes, graphic-heavy thumbnails and maps)
rather than an aspirational style. The site is built to make that kind of work
look deliberate instead of hiding it behind generic agency stock imagery.
