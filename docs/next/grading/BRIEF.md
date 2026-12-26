# The grading moment: brief (26 Dec 2026)

## What the founder said (voice, tidied)
"When people click a property they are taken to the chat interface where the scoring happens. There is an animation
where components add up one by one, below each other, and the screen goes up and up. It's very instant and
unprofessional and very uncool. There is also a 'Skip animation' option at the end: this is very bad. I want that whole
scoring animation redesigned into something very modern, very cool: a thinking process by CRUX, just like an AI shows
when it is thinking, with the shining effect. I want a unique animation for that scoring part. It is only going to run
once, at grading time, when a user clicks a project."

## The code today
- `apps/crux/src/components/fg1/GradingPanel.tsx` with its test and snapshots: a timed list, one row every 400 to 600 ms
  (14 steps), a "Skip animation" button after 2 s, a 1.2 s replay on later visits (localStorage
  `crux:fg1:grade-seen:<id>`), and afterwards a "7 of 7 checks scored / Review checks" fold.
- Used by `components/ask/ReplyView.tsx` (`reply.showSteps`, stage "grading" then "graded", `.ask-in ask-landed`) and
  `components/free-grade/HomeExperience.tsx`. `onPlayingChange` hides the feedback sheet. See `AskChat.tsx`,
  `useThreadScroll.ts`, `useAskThread.ts` for stage, scrolling and focus.
- Real answers of the grade service are saved here: `17012.json`, `19180.json`, `19681.json`.
- House motion to grow from, not copy: `.ask-sweep`, `.ask-mark`, `.ask-in` in `src/app/globals.css`, and
  `components/ask/WorkingLine.tsx` (each step takes the place of the one before, so nothing below it moves).
  `framer-motion` 12 is installed. Glyph: `components/brand/ComfHuttMark.tsx`. Colours and radii are tokens.

## What the result must do
1. Feel like CRUX is thinking, with a shine or light, and be its own idea, born from this product (a home, a plot,
   floors, records, seven checks, a letter). Not a spinner, progress bar, particle orb or a copy of another AI tool.
   One memorable element, everything else quiet.
2. A stable frame: one fixed place. No growing list, no page moving, no layout shift from the first frame to the letter.
   The grade card takes over from the same place. Prove it by measuring layout shift and scroll position.
3. About 4 to 6 seconds, with rhythm, not a metronome. Findings can be read or clearly glimpsed. The letter arriving is
   the payoff.
4. No "Skip animation" button and no other button in its place. Escape, a tap on the stage, or starting to type or ask
   finishes it at once with a graceful settle. A screen reader hears it politely, without a flood.
5. Once: the first time a person opens a project. Later visits show the grade straight away, no replay.
6. Truthful: the grade is already stored from public records. It is not computed live and no AI writes it. The words
   describe going through the record (real step labels and findings), never "calculating", "AI is analysing" or invented
   steps. A missing or warning step looks different from an OK one and is never hidden. Few, many and no steps all work.
7. Afterwards the checks can still be reviewed, calmly, with the summary count.
8. Everyone: reduced motion goes straight to the grade; forced colours; keyboard and focus; phone 360 to 430 and desktop.
   Only effects that stay smooth on a cheap Android phone (transform, opacity, masks). No new packages, no canvas or
   WebGL library.
9. Words live in `apps/crux/src/lib/ask/words/en.ts` and `gu.ts`. Reuse them where possible. A new English line needs
   Gujarati: list it (key, English, Gujarati) in `docs/next/grading-gujarati.tsv`; the founder reads all Gujarati. An
   agreement is always એગ્રીમેન્ટ, never કરાર. Gujarati is taller: check it.
10. Plain short copy. No all-caps labels, no decorative dashes, no gradient cards, no glow blobs, no purple.
