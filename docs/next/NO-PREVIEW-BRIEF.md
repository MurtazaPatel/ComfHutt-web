# Take the word "Preview" off CRUX, and a new line under the prompt box (26 Dec 2026)

## What the founder said (voice, tidied)
"On the live website it is written in many places 'CRUX Preview, not a valuation'. I want to remove that preview wording
everywhere. I want CRUX to be an official, professional product, not a preview of something. Also change the line below
the prompt box: very short, the one thing that is already written there, and also that CRUX is an AI, so it can make
mistakes, just like Claude and ChatGPT say."

## Decisions
- "Preview" as a name or label for CRUX goes away everywhere a visitor, a search engine or a shared link can see it.
- "Not a valuation" STAYS wherever it stands today: it is a legal safeguard, not a preview label.
- Never write "official" on the site: it could be read as a government service.
- The grade is made from public records, not by AI. Say AI only about the chat.

| Where | New English | New Gujarati |
|---|---|---|
| Line under the prompt box, everyone (`notSaved`, `box`, `boxUnknown`) | CRUX is AI and can make mistakes. Not a valuation. | CRUX એ AI છે અને ભૂલ કરી શકે છે. આ કિંમતનું મૂલ્યાંકન નથી. |
| Label on the grade card (`card.chip`) | CRUX grade | CRUX ગ્રેડ |
| `card.notValuation` | Not a valuation | કિંમતનું મૂલ્યાંકન નથી |
| `common.preview` (end of the card, end of a copied answer) | From CRUX. Not a valuation. | CRUX તરફથી. આ કિંમતનું મૂલ્યાંકન નથી. |
| Compare table source line | same sentence, ending "Not a valuation." | same, ending "કિંમતનું મૂલ્યાંકન નથી." |
| Share | Share this result / From stored public records. Not a valuation. / See what CRUX found for {project} | આ પરિણામ શેર કરો / જાહેર રેકોર્ડની માહિતી. કિંમતનું મૂલ્યાંકન નથી. / {project} વિશે CRUXને શું મળ્યું તે જુઓ |
| Feedback | How was CRUX? / Your feedback is saved. It helps us improve CRUX. | CRUX કેવું લાગ્યું? / તમારો અભિપ્રાય સેવ થયો છે. તેનાથી અમને CRUX સુધારવામાં મદદ મળશે. |
| Site name in link previews | CRUX by ComfHutt | same |
| Page titles | {name} {letter} — CRUX | same |
| Landing footer | CRUX covers Ahmedabad today. | |

Signed-out people were told under the box "This chat isn't saved", signed-in people "Answers are kept in your chats".
That fact must still be findable on a phone and on a computer in one calm place (for example the menu's sign-in text, which
already speaks of finding your chats again). Check it is; if not, add it there, not under the box.

Not to change: comments and code about link previews, the fact-sheet preview token, `src/preview/` (local tool), names of
files, routes, functions and keys. Do not edit `components/fg1/GradingPanel.tsx` or its test: another session is
redesigning it on `next/grading-motion`.

**Approved by the founder on 26 Dec 2026 ("yes start all") after seeing these lines.** Also approved:

| Where | Now | New |
|---|---|---|
| Link picture, badge top right (`app/p/[id]/opengraph-image.tsx`) | CRUX PREVIEW | by ComfHutt |
| Link picture, bottom line | Preview, not a valuation | Not a valuation (rest of the line stays) |
| Link picture, fallback name and button | Project Preview / View project Preview | Project / View project |
| Error, not-found, older and paused pages | CRUX Preview | CRUX |
| Privacy, disclaimer, method pages, landing | "the public Preview", "Free Preview", "the event Preview" | "CRUX" or "free grades", whichever keeps the sentence's meaning exactly |

On the legal pages only the name changes: no promise, limit or fact may change, and nothing else is rewritten. List every
legal sentence before and after in the report.
