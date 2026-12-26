# The example on the home page, round 2 (26 Dec 2026)

## The founder's words
Round 1: "I also want this example template that is in the hero section redesigned. It has old data and context, so please
make a new one, a better and unique one ... give me options to choose from."
After seeing round 1 (`rejected-round-1.png`: token receipt, floor list, hoarding, growing building):
"I didn't like any of these. I want MINIMAL BUT POWERFUL, like it shows the EXACT PAIN POINT that is solved. And if possible
also give options for a GRADING REPORT example template design too. And the designs should be VIEWABLE ALONG WITH THE HERO,
OR BELOW THE HERO, not by cutting the hero a little from above so that only then it's visible."

## What was wrong with round 1
Drawn props (pen, lamps, crane), many small texts, two or three ideas at once, a wink where confidence was wanted. And the
example always began in the last 140 pixels of the first screen, so its top edge looked cut off.

## Two pieces of work, one session each
**P. The pain point.** One thought a buyer recognises in two seconds and the answer CRUX gives. Branch `next/example-pain`.
**R. The grade report.** An example of what you get: a CRUX grade report, as a beautiful, calm template. Branch
`next/example-report`.
They may stand on the page together (P with the hero, R below), so they share the invented project and its numbers.

## The pain, exactly
A family is about to hand over a token amount, often a lakh or more, on the word of a broker or a sales desk. The facts that
matter are public, but spread over filings, plans and court records that nobody in the family can find or read. They learn
the bad news after they have paid. CRUX reads the records first and says in plain words: the grade, the one thing to look at,
and what to ask. People feel: "Can I trust this project?", "Will I get it on time?", "What are they not telling me?"

## Placement rules (hard)
- Kind 1, WITH the hero: the whole piece is visible on opening the page at 1280x720, 1280x800, 1440x900, together with
  headline, box and chips, with air around it. Nothing of any next section may peek in half. Today the hero ends about 659 px
  down at 1280x800, so there are about 120 px: that means a line or a strip, not a card. Spacing in the hero may be tightened
  a little; the headline, its animation, its light, the box and the chips stay as they are. On phones, where the hero fills the
  screen, the piece comes whole after it.
- Kind 2, BELOW the hero: the hero fills the first screen by itself (nothing peeks), and the piece is its own section, which
  fits whole into one screen at the sizes above and at 390x664.
- Say for each option which kind it is.

## Design rules
1. Minimal: one idea, one focal point, at most about 25 words for P and 60 for R, at most three text sizes, one accent, much
   empty space. If something can go, it goes. Power comes from the words, scale, contrast and timing, not from decoration.
2. No drawn props, no illustration, no mock browser or phone frame, no cards in rows, no chat bubbles, no blobs, no badges
   everywhere, no capital-letter labels. It should feel like a company people trust with the biggest purchase of their life.
3. Invented project "Namuna Heights", marked plainly as an example, once, small but readable. Numbers agree: 64 flats, 74%
   built on 30 September 2026, RERA date 30 June 2029, grade B+, 7 of 7 checks scored, 24 of 64 flats may be built only after
   another plot gets its completion permission, only project of this firm on GujRERA. Some courts not searched is always said
   in the report.
4. True: only what CRUX does today (see the two saved real grades and `apps/crux/src/content/cgm21.ts`). CRUX does not read
   hoardings or brochures. No forecast as a promise. No "official", "verified", "guaranteed", "first", "instant", "Preview", no
   GujRERA emblem, no attack on builders or brokers. Not a valuation. `scripts/landing-copy-guard.mjs` lists more.
5. House look: `apps/crux/DESIGN.md` and tokens. Phones 360 to 430 px matter most, then 1280 and 1440.
6. Motion only if it carries the meaning: once, under 4 seconds, nothing jumps; reduced motion shows the finished state.
