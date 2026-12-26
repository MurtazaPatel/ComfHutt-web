# "Preview" is off CRUX: report (26 Dec 2026)

Branch `next/no-preview`. Not merged, not deployed. The founder decides about going live.
A star (*) marks wording the brief did not give word for word. Please look at those.

## Please decide or check
1. **Menu text \*.** It said only "find your chats again", which does not plainly say that signed-out chats are not saved. As the
   brief allows, I added ", but chats are not saved" (Gujarati: ", પણ ચેટ સેવ થતી નથી"). It stands in the menu on phone and computer.
   The block there grew from 148 to 169 px so that the list above still does not jump after the sign-in check.
2. **Legal pages.** "Preview" became "free grades" where "CRUX" would have widened a promise to the whole product, for example
   "not shown or scored in the free grades". Where the sentence only says what may be shown, it became "CRUX".
   "Free grades usage events" is stiff English, but changes nothing else. The date on the pages was not touched.
3. **Company site, not changed.** `apps/main/src/components/ChoicesCard.tsx` says "Redirecting you to the live marketplace preview...".
   That is ComfHutt's marketplace, not CRUX. No approved words fit, and without "preview" the sentence would claim more.
4. **Ungraded projects** also carry the label "CRUX grade", above "Not graded yet", because both cards share the approved label.
5. **Gujarati lines with a star** were written by me and need a reader: `limit.sample` and `menu.signInWhy`.

## Lines in both languages
| Where | Before | After |
|---|---|---|
| End of the card and of a copied answer (`common.preview`) | CRUX Preview, not a valuation.<br>CRUX Preview. આ કિંમતનું મૂલ્યાંકન નથી. | From CRUX. Not a valuation.<br>CRUX તરફથી. આ કિંમતનું મૂલ્યાંકન નથી. |
| Line under the prompt box, everyone (`box.limits`) | Preview, not a valuation. This chat isn’t saved.<br>Preview, કિંમતનું મૂલ્યાંકન નથી. આ ચેટ સેવ થતી નથી. | CRUX is AI and can make mistakes. Not a valuation.<br>CRUX એ AI છે અને ભૂલ કરી શકે છે. આ કિંમતનું મૂલ્યાંકન નથી. |
| Under the box, signed in (`chats.box`), removed | Preview, not a valuation. Answers are kept in your chats.<br>Preview, કિંમતનું મૂલ્યાંકન નથી. જવાબો તમારી ચેટમાં સેવ થાય છે. | the one line above |
| Under the box, not known (`chats.boxUnknown`), removed | Preview, not a valuation.<br>Preview, કિંમતનું મૂલ્યાંકન નથી. | the one line above |
| Sample price note (local tool only) * (`limit.sample`) | Sample price, invented for this preview.<br>નમૂનાનો ભાવ, ફક્ત આ Preview માટે. | Sample price, invented.<br>નમૂનાનો ભાવ, સાચો ભાવ નથી. |
| Menu, sign-in text * (`menu.signInWhy`) | Sign in to save projects, compare them, keep a checklist and find your chats again. Grades stay free without it.<br>પ્રોજેક્ટ સેવ કરવા, સરખાવવા, ચેકલિસ્ટ રાખવા અને તમારી ચેટ ફરી જોવા સાઇન ઇન કરો. ગ્રેડ તેના વગર પણ મફત છે. | Sign in to save projects, compare them, keep a checklist and find your chats again. Grades stay free without it, but chats are not saved.<br>પ્રોજેક્ટ સેવ કરવા, સરખાવવા, ચેકલિસ્ટ રાખવા અને તમારી ચેટ ફરી જોવા સાઇન ઇન કરો. ગ્રેડ તેના વગર પણ મફત છે, પણ ચેટ સેવ થતી નથી. |
| Compare table, source line (`kept.compareSource`) | Source: GujRERA public records and the other sources named in each grade. Open a project to read them. Preview, not a valuation.<br>Source: GujRERA public records. બીજા સ્ત્રોત દરેક ગ્રેડમાં લખેલા છે; વાંચવા પ્રોજેક્ટ ખોલો. Preview, કિંમતનું મૂલ્યાંકન નથી. | Source: GujRERA public records and the other sources named in each grade. Open a project to read them. Not a valuation.<br>Source: GujRERA public records. બીજા સ્ત્રોત દરેક ગ્રેડમાં લખેલા છે; વાંચવા પ્રોજેક્ટ ખોલો. કિંમતનું મૂલ્યાંકન નથી. |
| Label on the grade card (`card.chip`) | CRUX Preview<br>CRUX Preview | CRUX grade<br>CRUX ગ્રેડ |
| Beside that label (`card.notValuation`) | Preview, not a valuation<br>Preview, કિંમતનું મૂલ્યાંકન નથી | Not a valuation<br>કિંમતનું મૂલ્યાંકન નથી |
| Share (`share.label`) | Share this CRUX Preview<br>આ CRUX Preview શેર કરો | Share this result<br>આ પરિણામ શેર કરો |
| Share (`share.text`) | CRUX Preview — stored public records, not a valuation.<br>CRUX Preview: જાહેર રેકોર્ડની માહિતી, કિંમતનું મૂલ્યાંકન નહીં. | From stored public records. Not a valuation.<br>જાહેર રેકોર્ડની માહિતી. કિંમતનું મૂલ્યાંકન નથી. |
| Share (`share.textFor`) | See the CRUX Preview for {project}<br>{project}નો CRUX Preview જુઓ | See what CRUX found for {project}<br>{project} વિશે CRUXને શું મળ્યું તે જુઓ |
| Share, title * (`share.title`) | CRUX Preview<br>CRUX Preview | CRUX<br>CRUX |
| Feedback (`feedback.title`) | How was this CRUX Preview?<br>આ CRUX Preview કેવો લાગ્યો? | How was CRUX?<br>CRUX કેવું લાગ્યું? |
| Feedback (`feedback.saved`) | Your feedback is saved. It helps the founders review this preview.<br>તમારો અભિપ્રાય સેવ થયો છે. તેનાથી અમને આ Preview સુધારવામાં મદદ મળશે. | Your feedback is saved. It helps us improve CRUX.<br>તમારો અભિપ્રાય સેવ થયો છે. તેનાથી અમને CRUX સુધારવામાં મદદ મળશે. |

## Lines in English only
These places have no Gujarati text of their own.

| Where | Before | After |
|---|---|---|
| Page title, `/p/[id]` | {name} · Grade B+ — CRUX Preview — CRUX | {name} · Grade B+ — CRUX |
| Shared-link title, `/p/[id]` | {name} · Grade B+ — CRUX Preview | {name} · Grade B+ — CRUX |
| Description when there is no summary, `/p/[id]` * | CRUX Preview from stored public records. Preview, not a valuation. | From stored public records. Not a valuation. |
| Site name in links: site, landing, `/ask`, `/gu/ask`, `/p/[id]` | CRUX Preview by ComfHutt | CRUX by ComfHutt |
| Site description * | CRUX Preview: free letter grades or Scorecards for… | CRUX: free letter grades or Scorecards for… |
| Link picture, badge | CRUX PREVIEW | by ComfHutt |
| Link picture, bottom line | Preview, not a valuation · Sources on the grade page | Not a valuation · Sources on the grade page |
| Link picture, no name / no result | Project Preview / View project Preview | Project / View project |
| Link picture, alt text * | CRUX Preview grade from stored public records | CRUX grade from stored public records |
| Landing footer | CRUX Preview covers Ahmedabad today. | CRUX covers Ahmedabad today. |
| Landing footer, chat switched off * | CRUX Preview: Ahmedabad, with more cities every week. | CRUX covers Ahmedabad today, with more cities every week. |
| Landing footer, Clear Limits | Preview, not a valuation. | Not a valuation. |
| How it works | No account and no quota for the free Preview. | No account and no quota for the free grades. |
| Error page | CRUX Preview | CRUX |
| Not-found page | CRUX Preview · 404 | CRUX · 404 |
| Paused page, label | CRUX Preview | CRUX |
| Paused page, heading * | Preview paused | CRUX is paused |
| Paused page, text * | We’re taking a short pause to check the preview. | We’re taking a short pause to check CRUX. |
| Older home, label * | CRUX Preview · Ahmedabad | CRUX · Ahmedabad |
| Older home, coverage line * | CRUX Preview: Ahmedabad. More cities every week. | CRUX covers Ahmedabad today. More cities every week. |
| Older home, loading | CRUX Preview | CRUX |
| Older home, share text | CRUX Preview — stored public records, not a valuation. | From stored public records. Not a valuation. |
| Older project page, share text | CRUX Preview — a grade from stored public records. Preview, not a valuation. | From stored public records. Not a valuation. |
| Older project page, four labels | CRUX Preview | CRUX |

## Legal and method sentences
Only the sentence holding the word changed. The text around it is the same.

| Page | Before | After |
|---|---|---|
| Disclaimer, sources | Name-only court matches are not shown or scored in the public Preview; | Name-only court matches are not shown or scored in the free grades; |
| Disclaimer, legal items | Legal items in the public Preview come from the court, tribunal and insolvency records named on each grade. | Legal items in the free grades come from the court, tribunal and insolvency records named on each grade. |
| Disclaimer, name matches | Name-only High Court, Supreme Court and other court matches are never publicly shown or scored in the Preview. | Name-only High Court, Supreme Court and other court matches are never publicly shown or scored in the free grades. |
| Disclaimer, Scorecard | Where we have enough records for only part of the picture, the event Preview may show a Scorecard with the number of checks completed and no letter. | Where we have enough records for only part of the picture, CRUX may show a Scorecard with the number of checks completed and no letter. |
| Privacy, what we collect | Free Preview usage events | Free grades usage events |
| Privacy, cookies | Our own Free Preview events are append-only and contain no IP address, user id, email or search text; a random identifier lasts only for the browser tab and is not kept on your device across days. | Our own free grades events are append-only and contain no IP address, user id, email or search text; a random identifier lasts only for the browser tab and is not kept on your device across days. |
| Privacy, how long | Free Preview usage events: retained as aggregate product measurements without IP address, user id, email or search text. | Free grades usage events: retained as aggregate product measurements without IP address, user id, email or search text. |
| Method, Scorecard | Scorecard is a time-limited Preview display controlled by the published launch rule. | Scorecard is a time-limited CRUX display controlled by the published launch rule. |
| Method, limits | Preview, not a valuation. | Not a valuation. |

## Left alone on purpose
Routes, file names, functions and the key `common.preview`; comments; the fact-sheet preview token; `src/preview/` and `/preview-map`
(local tool, "not found" on the live site); two search-engine settings on the company site (`max-image-preview`, `max-video-preview`).
`GradingPanel.tsx` and its test were not edited. Its label comes from the word file, so it now reads "CRUX grade" too.

## The line under the box
Measured at 360, 390, 430 and 1280 px, signed out, in both languages: always one line, no sideways scrolling, and the box in the same
place at the three phone widths. Signed in, checked at 390 px in English and 1280 px in Gujarati: same place as signed out.

## Results
| Check | Result |
|---|---|
| Type check | no errors |
| eslint on touched files | no errors |
| vitest, apps/crux | 60 files, 523 tests, all passed (521 before; 2 are new) |
| Design check, copy check, legal check | clean |
| Landing check | 11 of 11 pass |
| Repository lint gate | passes, 0 errors (see note) |
| `next build` with placeholder values | finished, exit 0 |

- Lint gate: the first run reported 730 errors, all in `.next-preview/`, the generated folder of the local preview. After deleting that
  folder: passes, 0 errors against a baseline of 3. The baseline file is configuration, so it was not lowered.
- Three snapshots and four test files that named the old words were updated. In the snapshots only those words changed.
- New test `src/test/no-preview-word.test.ts` reads every string and page text in `apps/crux/src` and fails if one says "Preview" again,
  in English, Gujarati or Hindi letters.

## How the pictures were made
- `api.comfhutt.com` is blocked from this session, so nothing was read from the live service. The grade of 17012 is the saved copy from
  the branch `next/grading-motion`. Its Gujarati sentences were not in that copy, so the record's own sentences show in English.
- I used the repository's own local preview (`scripts/preview/start.sh`) instead of the start command in the task: it needs neither the
  live service nor the sign-in service. The chat answers are its invented "TEST" answers, no AI was called.
- Its "All pages" tab was hidden for the pictures. The green line across the footer pictures is the site's own progress line.

Pictures are in `docs/next/no-preview/`; new and changed Gujarati lines are in `docs/next/no-preview-gujarati.tsv`.
