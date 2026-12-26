# R, the grade report: design notes (26 Dec 2026)

## 1. What a buyer wants from it
- **First two seconds:** is this project all right or not? One mark, no reading.
- **Next ten seconds:** what is the catch, and what do I say about it at the sales desk?
- **Then:** can I believe this? What was strong, what was thin, what did nobody look at, how old are the records.

So the order is mark, catch, question, basis. Seven checks are the basis. They are not the message.

## 2. One-page verdicts people already trust
| Page | What makes it clear | What we take |
|---|---|---|
| Lab report | Only the value outside the range is marked; normal ones stay plain | Mark the exception, let the rest be quiet |
| School marksheet | One result everyone looks for first, always in the same place | The grade is found without searching |
| Bank statement | No opinion, a date on everything | The date of the records, in plain sight |
| Exam result | One word: pass | A verdict comes before its evidence |
| Credit rating note | A letter, then one sentence that says why | Letter plus sentence. (CRUX is not a credit rating agency and must not look like one.) |
| Doctor's summary | Plain prose, and ends in what to do | It ends in an action, in words you can say aloud |

What they share: **one verdict, one exception, one next step, a date**, and black type on plain paper.

## 3. What the seven checks really say
In both saved real grades the same split appears. Four checks (price, construction, neighbourhood, paperwork) are scored and
carry no reservation. Three (legal, builder, land) are scored but carry a `reason`: something is still open. That is a better
"strong from weak" than seven numbers: **four strong, three open**. It needs no bar, no colour and no legend of points.

Scores behind the example (never shown), beside the two real B+ grades:

| Check | Paradise Exotica | Grand Serenity | Namuna Heights | Shown as |
|---|---|---|---|---|
| Price | 96 | 98 | 94 | strong |
| Construction | 69 | 98 | 88 | strong |
| Neighbourhood | 85 | 85 | 85 | strong |
| Paperwork | 82 | 82 | 82 | strong |
| Land | 81 | 91 | 71 | open: 24 of 64 flats wait for another plot |
| Legal | 82 | 82 | 82 | open: some courts not searched |
| Builder | 50 | 50 | 50 | open: no other project on GujRERA, neutral score |
| Overall | 72.9 | 77.9 | about 75 | B+ |

The "about 75" is my estimate, fitted to the two real totals; it was not run through the engine. It falls between two real B+
grades. Every check is at or between the two real values except Land and Price, which are lower.

## 4. Twelve layouts, judged
1. **Drop cap.** The report is one paragraph and the grade is its first letter. You read it like a note from a doctor.
   *Kept (R1). Quiet, and nobody does it. It lives or dies by the sentence.*
2. **The letter and the question.** B+ as tall as the screen on forest ink; beside it, only what to ask the builder.
   *Kept (R2). Two seconds, two things.*
3. **Names in bold and light.** The seven names run on as large text; strong ones bold, open ones light; touch one for its reason.
   *Kept (R3). The type is the chart. Shows that every check has a reason.*
4. **Marksheet.** Subjects left, marks right, result at the foot.
   *Rejected: seven equal lines, and the catch is buried in the middle.*
5. **Lab report.** Value, normal range, a mark beside the odd one.
   *Rejected: needs a "normal range" CRUX does not have.*
6. **Two halves.** Top half for you, bottom half for the builder, with a line to tear along.
   *Rejected as a prop. The thought behind it, words for the sales desk, went into R2.*
7. **Bank statement.** Dated entries, each filing adding or taking away, the grade as closing balance.
   *Rejected: many small lines, and it suggests points add up in a way they do not.*
8. **Sixty-four squares.** Every flat a square, 24 of them hollow, B+ in the corner.
   *Rejected: a picture of one finding, not a report; too near the rejected floor list.*
9. **One line, weak to strong.** The seven names placed along a single rule where the record puts them.
   *Rejected: five names sit within fifteen points of each other and collide on a phone.*
10. **Known, not known.** Two columns: what the records say, what nobody has searched.
    *Rejected: honest, but the grade loses its place and it reads like a disclaimer.*
11. **Telegram.** Four short lines of equal size: B+. Mostly strong. Ask about 24 flats. Some courts not searched.
    *Rejected: strong words, but no first thing to look at. R1 does it better.*
12. **Certificate.** Centred, framed, a rule and a signature line.
    *Rejected: looks like an official guarantee, which it is not.*

## 5. Left out on purpose
Scores, safety and worth totals, confidence, percent built, the RERA date, registration number, method version, a button, and a
heading that explains the section. The full grade has them. (R3 gives percent built and the RERA date when Construction is touched.)
The letter is in ink, not in the band blue of the live grade page: one accent on the screen, and it belongs to the catch.

## 6. The three options
All three are **kind 2**: their own screen below the hero. The hero fills the first screen alone (see `R*-hero.png`).
See one locally with `NEXT_PUBLIC_HERO_EXAMPLE=R1` (or R2, R3). Without the setting the present card stays.

**Recommended: R2.** It is the only one that works before anything is read: how good, and what do I ask. It is the page a family
would hold up at the sales desk. If it feels too loud under the hero, take R1. Take R3 if the aim is to show that every check
has a reason behind it.

### R1, the note
- **Idea:** the whole report is one paragraph, and the grade is its first letter.
- **Every word (62):** Namuna Heights, an invented example / B+ / A sound record. Strong on price, construction, neighbourhood
  and paperwork. Still open: the builder has no other GujRERA project; some courts are not searched. / Look here first. 24 of 64
  flats may be built only after another plot gets its completion permission. Ask: "Is mine one of them?" / Source: GujRERA
  filings, as of 30 September 2026
- **Strong:** calm and trustworthy; can be read aloud to a parent; prints well.
- **Weak:** it must be read. Someone who only glances gets the letter and little more.
- **Live grade later:** possible, but harder. The sentence must be put together from the checks and still read well.

### R2, the letter and the question
- **Idea:** only two things are big: how good it is, and what to ask.
- **Every word (63):** Namuna Heights, an invented example / B+ / A sound record. Strong on price, construction, neighbourhood
  and paperwork. / "Is my flat one of the 24?" / Ask this first. 24 of 64 flats may be built only after another plot gets its
  completion permission. / Still open: the builder has no other GujRERA project; some courts are not searched. / Source: GujRERA
  filings, as of 30 September 2026
- **Strong:** understood in two seconds; the question is something no listing site gives.
- **Weak:** the loudest. The dark screen also uses the page's one strong contrast early, above the dark blocks further down. The
  question comes before its explanation, so "the 24" is a small riddle for a second.
- **Live grade later:** yes, with one new thing: a short form of the question. The live `ask_builder` lines run to about 20 words.

### R3, bold and light (moves only when touched, `R3.mp4`)
- **Idea:** the type is the chart. Bold names are strong, light names are still open; touch one to read why.
- **Every word at first sight (58):** Namuna Heights, an invented example / B+ / A sound record. Bold is strong, light is still
  open. / Price Construction Neighbourhood Paperwork / Land Builder Courts / 24 of 64 flats may be built only after another plot
  gets its completion permission. Ask: "Is my flat one of them?" / Some courts are not searched. Source: GujRERA filings, as of
  30 September 2026
- **When touched:**
  - Price: The declared price is within the fair range of nearby projects.
  - Construction: 74% built on 30 September 2026. The RERA date is 30 June 2029. Ask: "What work is left, and in what order?"
  - Neighbourhood: Daily needs are close by, going by map data.
  - Paperwork: The key papers are on record and the latest filing was on time.
  - Builder: This is the only project of this firm on GujRERA, so there is no record to judge. Ask: "Which projects have the
    partners completed before?"
  - Courts: No confirmed cases so far, but some courts are not searched. A case there would not show here. Ask: "May I have a
    written list of any pending cases?"
- **Strong:** all seven checks at a glance without a bar or a number; the least text; works by touch and keyboard.
- **Weak:** bold and light must be explained in a line. The question is the smallest of the three. It uses four text sizes, one more than the brief allows.
- **Live grade later:** the easiest. Light is a check that carries a `reason`, bold is one that does not.

## 7. What was taken away, round by round
- **R1:** 66 words to 63 to 62. Two "and"s and "its" went, and the question got its own line so it never breaks.
- **R2:** the first round had no sentence that said what B+ means and a run-on foot. The sentence moved beside the letter, the
  foot became two lines, then the spacing was cut until a 360x640 phone held it.
- **R3:** "with three points still open" went, and the key moved from the foot to the letter. The mixed run of names became two
  lines. The question got its own line.

## 8. Things to know
- **Checked:** report and first screen at 1280x720, 1280x800, 1440x900, 390x664, 390x844, 360x640, 320x568, 430x932, 768x1024,
  667x375 and 1920x1080. No sideways scroll. Each report fits one screen at all of them except 320x568 and a phone held
  sideways (667x375), where it runs on. After the last edit only the date's line break changed; 1280x800 and the 360 and 390
  phones were photographed again.
- **The hero on a small phone** (390x664) is 785 px tall by itself, so its third chip is cut by the fold. That is so today and
  was not touched. No report peeks in.
- **"As of 30 September 2026"** is the date of the GujRERA filings. In a live report the neighbourhood comes from map data and the
  court search has its own dates, so a live version needs those credits too.
- **The letter's colour** is ink here, while the live grade page shows B+ in its band blue. Using the blue would add a second accent.
- **"Strong"** in a live version needs a rule the founder agrees to: no open `reason` is not enough by itself. Construction at
  Paradise Exotica scores 69 and carries no reason.
- **The thin green line** at the very top of the pictures is the page's own reading progress, not part of a report.
