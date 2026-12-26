# The example under the hero: options to choose from (26 Dec 2026)

## What the founder asked
"I also want this example template that is in the hero section redesigned. It has old data and context, so please make a
new one, a better and unique one. Use Opus 5.6 high for brainstorming the best design and give me options to choose from."
This round makes OPTIONS. Nothing on the site changes until the founder picks one.

## What stands there today
The card at the bottom of `apps/crux/src/components/landing/HeroSection.tsx` (picture: `home-today.png`): a fake browser
frame, an "EXAMPLE" badge, B+, and a table of seven checks with one short verdict each.
What is wrong with it:
- Old facts: "6 of 7 checks scored" and "Land: not scored". Today all seven checks are scored on real projects.
- Old idea of the product: a table. CRUX is now a conversation: you type a project, it reads the record, grades it, says
  what to look at first, what to ask the builder, compares, remembers, and answers in English and Gujarati.
- It repeats the "Seven checks" section two screens below, in the look of every software landing page.
- On most screens it is cut by the bottom of the window, so its first 150 pixels must already say something.

## What a visitor should feel
A family in Ahmedabad is about to pay a token amount for a flat. In five seconds, without reading much, they should think:
"This knows things about the building that the broker did not tell me." The hero above has promised that in words; the
example is the proof. One surprising, concrete finding is worth more than seven small verdicts.

## True material (use its shape; the two saved real grades are beside this file)
- "The approved plan says 44 of the 130 flats may be built only after another plot gets its completion permission."
- "The builder's filings report 72% of the work done, but 46% of the estimated cost spent."
- "Reported progress went from 50% to 73% in a year. At that pace about 15 months are left; the RERA date is 30 months away."
- "This is the only project GujRERA lists for this firm." "Two roadside strips stay open to the public."
- With each: why it matters, what to ask the builder, and the source with its date.
- Grade B+, 7 of 7 checks scored; what was not searched is always named.

## Rules
1. Keep the hero above exactly as it is (headline, light, box, chips). The example belongs to it, and must not compete with
   the headline or with the box, which is the thing to click.
2. Content is an INVENTED project, clearly marked as an example, also in a screenshot. No real project, builder or person in
   a promotional place. The numbers must agree with each other and be plausible for Ahmedabad.
3. Honest: only what CRUX does today. No "official", "verified", "guaranteed", "first", "instant", no word "Preview", no
   suggestion that GujRERA, a court or a bank stands behind it, no GujRERA emblem. A grade is not a valuation.
   `scripts/landing-copy-guard.mjs` and `scripts/landing-acceptance.mjs` list more; read them.
4. House look: `apps/crux/DESIGN.md`, tokens in `globals.css`. New since today and worth knowing: the grading moment, an
   apartment block whose windows light up floor by floor and then spell the letter (`components/fg1/GradingPanel.tsx`,
   `grading-plan.ts`). An option may build on it, but not all of them.
5. No template look: no fake browser frame, no row of equal cards, no floating glass, no gradient blobs, no dashboard
   collage, no typing chat bubbles as every AI site has them, no capital-letter labels over everything.
6. Plain words a first-time buyer understands. At most about 60 words visible at once.
7. Phone first: 360 to 430 px wide. Then 1280 and 1440. Good without motion too; motion plays once, when seen, under 6 s,
   nothing on the page jumps. Reduced motion shows the finished picture.
8. No new packages, no pictures from elsewhere; draw with HTML, CSS and SVG.
