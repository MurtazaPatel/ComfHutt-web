# The grading moment: report

Status: finished on the branch `next/grading-motion`, waiting for the founder's look. Nothing is merged or live.
Look at `phone.mp4` and `desktop.mp4` first; `phone-sheet.jpg` and `desktop-sheet.jpg` show a frame every 250 ms.

## The idea in three sentences
A block of flats stands inside the grade card, with one floor for each of the seven checks and the GujRERA records as
the ground it stands on. A light is carried through it, and each floor lights up as its record is read, while the real
finding is shown beside it. Then most windows go dark, the ones left spell the grade, and the letter steps out into its
place in the card.

## Concepts

### 1. The lit building (chosen)
An Ahmedabad apartment block at dusk stands inside the grade card: seven floors, one for each of the seven checks, on
open parking pillars, which are the GujRERA records everything rests on. A lamp is carried through the building, seen
only through its windows. A floor lights when its record has been read. At the end the lights go out in some windows and
stay on in others, and what is left spells the letter.

    0.0 s  dark building, name of the project above it     | the lamp enters at the pillars
    0.3 s  parking bays light, "12 quarterly filings found" | lamp climbs
    1-4 s  floors light one after another; a missing record leaves hatched windows, a warning half-lit amber ones
    4.3 s  a breath, the lamp goes out
    4.5 s  from the ground up, windows go dark or bright: B+
    5.5 s  the letter steps out of the building to its place in the card, and the card is simply there

As the founder would criticise it: "Is it a toy? Is a green D a celebration?" So: no bounce, no confetti, and the letter
is lit in plain near-white, never in the colour of a good result. "Fourteen findings in four seconds?" They can only be
glimpsed; warnings and missing ones stay longest, and all can be read afterwards.
Why it wins: seven checks are seven floors, and a letter made of windows needs exactly seven rows. It could not belong
to another product.

### 2. The survey sheet (rejected)
The light walks a plot boundary, corner by corner, then fills the plot with the letter.

    line starts at a corner | seven sides drawn, one per check | plot fills | letter stamped

Criticism: a line drawing itself round a shape is a progress ring with corners. The layout plan is already used on the
"Your questions" page. Nothing says home.

### 3. The register (rejected)
A page of the register; a bright line reads down it, entries ink in, the letter is stamped.

    blank ruled page | bright line moves down | seven entries inked | stamp

Criticism: every AI product that "reads a document" has this scanning line, and the landing page already has it. By the
rule in the task, thrown away.

## What I changed after looking at the frames
1. First pass: the other windows did not go dark, so the letter was hard to read; the summary showed through the fading
   building. Fixed both and made the building larger.
2. Second pass: there was an almost empty moment between building and letter. The letter is now there before the
   building goes. On short phones the findings were below the fold, so the building is lower there.
3. Third pass: the feedback icon in the header vanished during play and pushed its neighbours. It now keeps its place.

## How it behaves
- Plays in full every time someone opens a project (changed 27 Dec 2026; it used to play once per project and browser).
- No button. Escape, a tap on the building or the words, or starting to type ends it. Only putting the cursor in the box does not.
- Reduced motion, or a record with no steps: straight to the grade.
- Missing records are hatched windows, warnings are amber and half lit. Both also say so in words and stay longest.
- "7 of 7 checks scored, Review checks" is now a closed row inside the grade card, on every visit and on shared links.
- The card has its full size from the first frame. The result is laid out but hidden, and out of reach of the keyboard and
  screen readers until it shows. A screen reader hears two lines: reading the checks, then the grade.

## Measurements
Production build, Chromium without a graphics card, saved answer 17012 (14 steps). Not measured on a real phone.

| | 390 x 844 | 1280 x 800 |
|---|---|---|
| Until the card takes over | 5.5 s | 5.5 s |
| Until everything is still | 6.2 s | 6.2 s |
| Layout shift, first frame to the end | 0 | 0 |
| Page scroll, first frame to the end | 0 px | 0 px |
| Frames a second, normal / 4x / 6x slower CPU | 60 / 60 / 59.6 | 60 / 59.8 / 59.6 |
| Longest frame at 6x slower | 50 ms | 50 ms |

With three steps it took 4.0 s to the card (measured on the development server).

## Checks, as they came out
- vitest, last run: 323 of 323 passed (fg1, ask, free-grade and the libraries behind them).
- In one earlier run, with other work on the machine, `Account.test.tsx` failed once ("takes the open chat..."). It then
  passed 3 of 3 alone and in the last full run. It does not play the animation. I take it for a timing wobble, not proven.
- Type check: passes. eslint: 0 errors, 1 old warning in `Usage.test.tsx`. `next build` with placeholder values: passes.
- design, copy, landing and legal checks: pass.
- Two `GradeView` snapshots were updated on purpose (the review row and wrappers).
- `AskChat.test.tsx`: the tests that wait for a grade now wait until it can be reached, not only until it is in the page.
- Looked at by eye: Gujarati, warnings, three steps, a D, forced colours, 360 x 640, 390 x 664, 320 x 568, 667 x 375.
- Tried in the browser: Escape, tap, typing, reduced motion, second visit, no steps.
- The scorecard (no letter) is covered by a test only: the site's own date rule now turns scorecards into "not graded".

## Files
- `components/fg1/GradingPanel.tsx` rewritten; `grading-plan.ts` (timing, floors, letters) and `StepsReview.tsx` new
- `components/fg1/GradeView.tsx`: a place for the moment, and the review row
- `components/ask/ReplyView.tsx`, `components/free-grade/HomeExperience.tsx`: use it inside the card
- `components/ask/useThreadScroll.ts`, `AskChat.tsx`: the page no longer follows the steps
- `components/fg1/FeedbackSheet.tsx`: keeps its place while hidden
- `app/globals.css`: the building; `words/en.ts` and `gu.ts`: nine unused lines removed
- Tests: `GradingPanel.test.tsx` rewritten, `AskChat.test.tsx`, one snapshot file

## New Gujarati lines
None. Every word shown existed already, so there is no `grading-gujarati.tsv`.

## Good to know, and what I am unsure about
- **To see it again** on a project you opened before, use a private window. The old "seen" mark still counts.
- **Shared links** (`/p/...` opened directly) show the grade at once, as before. It plays when a project is chosen in CRUX.
- **Analytics:** `animation_completed` used to be sent also when almost nothing played (reduced motion, replays). Now
  neither event is sent when nothing played, so its number will drop. A quiet early finish counts as skipped.
- **Speed of the findings:** 14 findings in 3.6 s is a glimpse, about a quarter of a second each. Fewer steps would be better
  than a slower film; that is a decision for the grade service.
- **Very small screens:** at 320 x 568 and on a phone held sideways, the header and the box leave no room for the findings.
  They are in the review row afterwards.
- **"7 of 7 checks scored"** can stand beside hatched windows. Both are true (a check can be scored with a gap in it), but a
  sharp reader may ask.
- The address in the task for the preview needs `/api` at its end. I used a dead local address with the saved answers,
  so no question and no page of mine depended on the live service.
