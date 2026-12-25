# Session 1, better chat: report (25 December 2026)

**Code to review and examine:** server `comfhutt-backend` `35eda6f`, website `ComfHutt-web` `d9de511`, both on `next/chat`. Later commits on these branches add documents only.
Nothing was merged, deployed or switched on. No paid AI call was made. Both branches merge into today's `main` without a conflict (`git merge-tree`).

**Everything about the quality of the AI's own words is still open:** only the stand-in model ran. The paid exam decides that.

## What a person gets now
| | Instant | Medium | High |
|---|---|---|---|
| Shape | the answer, one next step | answer, record, an expert's reading, next step | full investigation: also what is unknown, questions for the builder, papers in order, a table for two projects |
| Words with the stand-in (guest / signed in) | 78 / 78 | 273 / 351 | 759 / 837 |
| Free questions used | 1, or 0 when the record answers | 1 | 2 |

- **Personal:** five questions after the first sign-in. If the AI writes no line for the person, code does (15 sentences, by what they chose). Instant has it too, free.
- **Remembers across chats:** "What did we say about possession last time?" finds the person's own saved answer and quotes it with its day, in whole lines, so no caution is lost. A plain question of this kind is free. "…and is it still so?" lets the AI go on.
- **Detail:** "explain in detail" lengthens any level, also Instant.
- **Languages:** the headings follow the language of the answer: English, Gujarati, Hindi. Home wishes have words in all three; the Hindi ones cannot be seen yet, because the website has no Hindi screen.

## The five points
1. **Server joined with memory:** done. Recall was the missing piece (`looking-back.ts`, `answer-recall.ts`).
2. **Website:** done. Question 5 fits a 360 x 640 phone in English. In Gujarati it fits 360 x 700 and scrolls 15 px at 640.
3. **Website and server together:** done, in a real browser against the real server code with an in-memory database. Script: `apps/crux/scripts/preview/fit-check.cjs`.
4. **Waiting:** measured, below.
5. **`AskChat.tsx` split:** it had grown to 1,071 lines and is now 805, with eight new files. Code was moved, not rewritten. My aim was under 550; going further means moving the actions too, which I left out as riskier.

## Found in the review and corrected
- **The live website would have lost lines.** It throws away the new kinds of line and says a part is missing. The new website now asks with `?v=2`; without it the server sends what the old page can read.
- A saved comparison table could go on showing the grade of a project that is hidden later.
- The money held for an answer ($0.03) was less than half of the one measured Medium answer ($0.065). Now $0.015, $0.07 and $0.20 by level. High is an estimate.
- "Construction and delivery:" and "General knowledge:" stood in bold before almost every line. Now once, where it changes.
- The comparison table was cut off on a phone. Two projects now fit.

## Waiting, on a 360 px phone
The stand-in has delays set by me: first AI word after 1.8 s, 8 s and 20 s, each check 1.2 s. The one real Medium answer so far took 10.6 s to the first word and 27.4 s in all, so real times will be longer than these.

| Level | Sign of work | First line (from the record) | First line by the AI | Whole answer | Longest time with nothing new |
|---|---|---|---|---|---|
| Instant | 0.1 s | 0.6 s | 4.2 s | 5.2 s | 1.8 s |
| Medium | 0.1 s | 0.6 s | 10.5 s | 16.5 s | 7.8 s |
| High | 0.1 s | 0.6 s | 22.4 s | 41.2 s | 10.2 s |

During the silence the screen shows one moving line; on High it adds "A full answer takes about a minute".

## What was run
| Check | Result |
|---|---|
| Server: chat, saved chats, memory | 249 passed, 0 failed, 1 skipped (needs private project files) |
| Server: migrations on a throwaway Postgres 16 | 3 passed |
| Server: grading, web, lens, scoring, CGM-2.1 | 1,367 passed, 0 failed, 8 skipped |
| Server: types, lint, build, three "up to date" checks | clean (3 old lint warnings) |
| Website: unit tests | 403 passed |
| Website: types, lint gate, copy, design and legal guards, production build | clean |
| Together, phone and desktop | all checks passed: 3 levels, guest and signed in, table, steps, internet lines, saved chat reopened, looking back, Hindi, Gujarati, no sideways scrolling |
| Website of today (`main`) with the new server | works, no "part is missing", saved chat reopens |
| New website with the server of today (`main`) | works, shorter answers; the "About you" part stays away |

Not run: the paid exam, load with 100 people, real accounts, a real phone.

## Pictures
In `ComfHutt-web/docs/next/chat-shots/`, `phone-` is 360 px and `desktop-` 1280 px: `guest-instant`, `guest-medium`, `guest-high`, `member-instant`, `member-high-compare`, `saved-chat-reopened`, `looks-back`, `question-5`, `settings`, `hindi`, `gujarati`. Also `phone-high-after-15s` and `live-website-new-server`. Projects and texts are invented. The tab "All pages" exists only in the preview. The longest answers are cut at the end of the picture.

## Switching on
Server (Azure):
| Setting | Value |
|---|---|
| `CGM21_PUBLIC`, `CRUX_ASK_ENABLED` | `1`: the chat itself |
| `CRUX_ASK_THREAD_KEY` | a secret of 32 characters or more, the same on every copy |
| `CRUX_ASK_COPIES` | the true highest number of copies. Without it the AI stays off |
| `CRUX_ASK_DAILY_USD` | to be set by the founder after the exam |
| `CRUX_ASK_MEMORY` | **new, off.** Five answers, notes, looking back. Only after its words are in the privacy policy |
| `CRUX_ASK_WEB` | off until the paid exam has passed and the new website is live |

Website (Vercel): `NEXT_PUBLIC_CRUX_CHAT=1`, `NEXT_PUBLIC_CRUX_CHAT_TYPED=1`. The database table is live already; nothing to apply.

## Order of deployment
1. Paid exam on the two commits above.
2. **Server first.** The website of today keeps working, because it does not send `?v=2` and then gets only the kinds of line it knows. The other way round also works, but with the short answers of today.
3. Website.
4. Privacy wording approved, then `CRUX_ASK_MEMORY=1`. Then `CRUX_ASK_WEB=1`.

For about a minute, while old and new copies run side by side, an open chat can start fresh once.

## Going back
- **One part:** empty `CRUX_ASK_WEB` or `CRUX_ASK_MEMORY`. People can then still delete their data, but not see it.
- **Website:** go back to the last deployment; the new server serves it.
- **Server:** go back to `7bef475`; the new website works with it. Open chats start fresh once. Saved answers with a table show as held back until the newer server is there again. Do not leave it for long: the older server does not delete the memory row when an account is deleted.
- Never edit or drop the live migration for this. Details: `docs/ROLLBACK.md` in the server repository.

## For the founder to decide
1. **Privacy wording**, in `docs/next/LEGAL_NEEDED.md`. The live policy does not name the five answers, the notes, looking back, or internet search.
2. **Daily money.** At $0.065 for a Medium answer, 100 people with five questions each cost about $32 a day; the default is $10. This rests on one measured answer.
3. **Gujarati:** 158 lines to read in `comfhutt-backend/docs/next/chat-gujarati-lines.tsv`. The new Hindi sentences need a native reader too.

## Defaults I chose
- Memory got its own switch and starts off, because of the privacy policy.
- An earlier chat about religion or caste is never quoted back.
- When the day's money is enough for Medium but not for High, High is answered at Medium and says so. That sentence was reworded in all three languages.

## Known limits
- Looking back compares words, not meaning, in the 60 newest chats. An unusual way of asking is missed.
- The stand-in agrees with every line. How often the real check refuses an expert's reading is unknown.

## Try it
```sh
# server repository
SPEED=0.15 CRUX_ASK_WEB=1 node --import tsx scripts/buyer-agent/joined.ts
# website, apps/crux (PREVIEW_DATA: a folder of project files, may be empty)
AGENT_URL=http://127.0.0.1:4597 ACCOUNT_URL=http://127.0.0.1:4597 PREVIEW_DATA=<folder> scripts/preview/start.sh
NODE_PATH=$(npm root -g) node scripts/preview/fit-check.cjs <folder for pictures> phone
```
