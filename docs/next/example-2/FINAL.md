# Final draft: before and after the token, then the example report

Written 26 Dec 2026. Words first, then the page.

## 1. The words, and what makes each one true

"Real grade" means the two saved ones, `real-grade-17012.json` and `real-grade-19180.json`. Namuna Heights and its numbers are made up.

### Before and after the token
| Line | What in the product makes it true |
|---|---|
| Find the problem before you pay. | The pain itself. CRUX reads records that are public before any token is paid. It does not say CRUX finds every problem |
| Can our flat be built yet? | Real grade 19180: "44 of the 130 flats may be built only after" another plot gets its permission |
| CRUX reads the public records for you and tells you in simple words. | `cgm21.ts`: seven checks read from GujRERA filings, tribunal and court data, land papers. Each finding has a plain "saw" and "why" |
| In this made-up example, 24 of the 64 flats must wait for another permission. | Same finding as 19180, with the example's numbers. Marks the example |
| Not after you pay. | The other half of the same sentence |
| Our flat can’t be built yet. | The same fact, learned late |
| The paper was always public, but hard to find and read. Now the token is already paid. | In 19180 the condition stands on the approved plan. Nobody is blamed: not the family, not the seller |

### The example report
| Line | What in the product makes it true |
|---|---|
| This is what you get from CRUX. / One grade, seven checks, and what to ask the builder. | A grade page has a letter, seven checks and `ask_builder` lines |
| Namuna Heights, a made-up example | The mark, once, beside the letter |
| B+ / A good record, with a few things to ask about. | Both real B+ grades: four checks without a reservation, three with one |
| Good in the records: Price, Construction, Neighbourhood, Paperwork | The four checks whose `reason` is empty in both real grades |
| Ask about these: Land, Builder, Courts | The three checks that carry a `reason` in both |
| Touch any word to see what we found. | Each name is a button that shows its finding |
| Some courts are not searched yet. This is not a valuation. | `not_searched` in both real grades; the price check is "a fair-range comparison, not a valuation" |
| Source: GujRERA filings, as of 30 September 2026 | The founder's fixed wording (D56) |
| Check your project | Puts the cursor in the hero's box |

### What each check says when touched
| Check | Question and answer | What makes it true |
|---|---|---|
| Price | Is the price fair for this area? The price the builder gave RERA is in the fair range for projects nearby. | "Declared price is within the fair range of nearby projects" |
| Construction | How much is built so far? The builder told RERA 74% by 30 September 2026. The RERA date to finish is 30 June 2029. | Built share and RERA date from the builder's own filings. No promise about the date |
| Neighbourhood | Are daily needs close by? Yes, going by the map. We do not visit the site. | "Neighbourhood checked from map data"; footer: not a site inspection |
| Paperwork | Are the main papers there? Yes. The main papers are with RERA, and the builder’s last update came on time. | "5 of 5 key papers on record", "latest quarterly filing was on time" |
| Land | Can every flat be built now? Not yet. 24 of the 64 flats must wait. Another plot has to get its permission first. Ask the builder: “Is my flat one of them?” | 19180, `note:n1`, and its `ask_builder` |
| Builder | Have they finished homes before? We can’t tell. RERA shows no other project under this firm’s name. Ask the builder: “Which projects have you finished before?” | "No other GujRERA project under this registered firm name. Earlier work under another firm name would not show here" |
| Courts | Are there any court cases? No confirmed case so far. But a case in a court we have not searched would not show here. Ask the builder: “Can I have a written list of any cases?” | "No confirmed cases so far, but some courts have not been searched" |

### Changed from the starting words, and why
- **A line at the top of each half.** The big question alone did not say the pain to someone who had never heard of CRUX. The sentence is cut by the payment, as the screen is.
- "But nobody at home had read it" became "hard to find and read". The first sounds like the family's fault.
- "You know it before you pay" went: the top line says it already.
- "Is the work moving on time?" became "How much is built so far?". CRUX compares progress with the RERA date; it cannot say it will be on time.
- "Bold is strong, light is still open" became two plain labels, "Good in the records" and "Ask about these". Nothing to decode, and it does not depend on colour or weight.
- The question for Construction ("What work is left?") went, so that only the checks under "Ask about these" ask something.

Words: 65 before and after the token; 108 in the report at first sight.

## 2. Read cold
I judged this myself from the pictures. No real buyer has been asked; five minutes with two or three parents would be worth more.

| Who | After three seconds | After ten |
|---|---|---|
| A parent with little English | "Find problem before pay." Then: our flat can't be built. The full stop after the question mark does the rest | CRUX reads the papers for us |
| Thumb on a phone | The light half says before, the dark half says after; both fit one screen | 24 of 64 flats must wait |
| Never heard of CRUX | It finds problems with a flat before you pay | It reads public records; the report below shows a grade and what to ask |

The first try, without the top line, failed for the third reader: "Can our flat be built yet?" alone could be a builder's advertisement.

## 3. What was built
- `BeforeAfterToken.tsx` and `ExampleReport.tsx` in `components/landing`, placed in `app/page.tsx` below the hero. They show only when the chat's hero does, because the link leads into its box.
- Gone: the old example card, options P1, P2, R1, R2, the switch `NEXT_PUBLIC_HERO_EXAMPLE`, and the styles only they used (`anim-stamp`, `anim-scan`, `crux-row`). Nothing else used them. No test described the old card. `DESIGN.md` is updated.
- The dark half arrives once. The report moves only when touched, and nothing around it shifts. With reduced motion or without scripts the finished state stands.
- The picked check has a thicker line as well as a green one, so it does not depend on colour.
- The B+ is smaller than in R3 (180 px, was 232), to make room for the new words on a 720 px high screen.

## 4. For the founder: what repeats further down (not changed)
1. **"Seven checks. No hidden score."** lists the same seven again, two sections after the report, under other names: Legal Safety for Courts, Delivery Track for Construction, Location & Livability for Neighbourhood, and so on. A reader may think they are different checks. This is the one worth fixing: use the same names, or shorten the section to the method link.
2. **"How it works", step 3** ("See a letter grade ... names its source") says again what the report has just shown. It does add one thing the report does not say: some projects get no letter.
3. **Pricing** lists "Seven checks with reasons and sources" once more. Normal for a price list.
4. The hero already says "before you pay the token", and the next screen begins with the same thought. I think that helps.

## 5. Seen and checked
- First screen, before and after, and report viewed at 1280x720, 1280x800, 1440x900, 360x640, 390x664, 390x844 and 768x1024. Measured, and some viewed, at 320x568, 430x932, 667x375, 844x390, 1024x768 and 1920x1080. No sideways scroll.
- Before and after fits one screen at every size asked for, the smallest phones included. The report fits one screen on computers and the tablet; at 390 px wide it is 989 px high.
- All seven checks touched at 360, 390, 768 and 1280 wide: every text fits, nothing moves. The link puts the cursor in the box.
- At 360x640 and 390x664 the hero is taller than the screen by itself and its third chip is cut by the fold. That is so today.
- The project names under the box come from a stand-in; the third, "Example Residency", is invented. The hero picture leaves out the faint paper grain and uses 256 colours, to stay under 700 KB. `FINAL-phone-2.png` shows the whole report, so it is taller than 844.

## 6. Checks (26 Dec 2026)
| Check | Result |
|---|---|
| Type check | passes |
| eslint, every file changed against `main` | passes |
| vitest, all of apps/crux | 61 files, 537 tests, all pass (4 of them new) |
| `design:check`, `copy:check`, `landing:check` (11/11), `legal:check` | pass |
| `next build`, with placeholder keys | passes |
