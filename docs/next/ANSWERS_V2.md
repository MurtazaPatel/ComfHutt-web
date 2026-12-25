# CRUX answers, version 2 (founder's request, 25 Dec 2026) — launch blocker

Founder's words: answers must be "personalised, formatted, in detail if asked", effort levels must have an effect, "users have limited questions each day, they should get more out of what they have, no matter the cost"; a questionnaire at sign-in that personalises answers; memory and context for all chats; the agent "should be a real estate expert so it can help understand and investigate the project like a real expert does"; "internet search is allowed".
Found causes: prompt says "two to four short sentences"; instant and medium both think at `low`; coded one-line answers ignore the level; no headings/lists/tables; rules let it repeat cards but not reason; memory = 6 turns, 2 hours, one chat.

## 1. Levels (server, LEVELS + prompt)
| Level | Thinking | Shape | Aim |
|---|---|---|---|
| Instant | low | direct answer, 2-4 lines, one next step | 50-90 words, first line < 3 s |
| Medium | medium | the answer first, then 2-4 titled sections with bullets, then what to do next | 200-350 words, done < 25 s |
| High | high | an investigation: short answer; what the record shows; how an expert reads it; what it means for YOU; compare table when it helps; what is still unknown; exact questions for the builder; papers, in order | 600-1,000 words, done < 75 s, streaming all the way |
"In detail", "explain more" lengthens any level. A greeting or a yes/no stays short at every level: length must earn its place, no padding, no repeating.
Coded answers: on Instant they stay as they are (free). On Medium and High the coded fact is the first line at once, and the AI goes on from there (one question is counted). If the AI fails, the coded line stands alone and is not counted.

## 2. Format contract (server -> website, SSE `statement`)
New optional fields, old ones unchanged:
- `section`: `answer | record | expert | for_you | compare | unknown | ask_builder | papers | next | web` or null. Code owns the headings, in en/gu/hi; the model only picks the key. So a heading can never carry a claim.
- `format`: `text | bullet | step`.
- `kind` gets two more: `view` (an expert's reading) and `web` (from the internet).
- new event `table`: `{ section:"compare", columns:[text], rows:[[text]], sources:[...] }`, built by code from cards the model names.
- a `web` statement has `sources:[{ type:"web", title, url, site, seen_at }]`, link beside the line. https only, shown as text, opens with rel="noopener nofollow".
Saved chats keep all of this and show it the same way. Unknown section/format/kind in the browser: show as plain text.

## 3. The expert (server)
- New statement kind `view`: joins cards and says what an experienced adviser reads from them, what usually needs checking next and why, what would change the picture, what to settle in which order, how to prepare for the talk with the builder. It cites its cards, values only through slots. Simple comparisons of two cited values are allowed ("the work is reported further along than the spending").
- Still never: safe/clean/guaranteed, buy or don't buy, price or date forecasts, a motive, blame or an accusation, a letter other than ours. The judge gets its own rule and examples for `view`. The judge stays separate and fails closed. The grade and legal/builder/land findings are still written by code.
- Expert notes: a file of short, sourced rules a Gujarat buyer's adviser knows (10% limit before a registered agreement, the 70% account, 5-year defects, interest for delay, registered agreement, stamp duty and registration in Gujarat, GST on under-construction homes, TDS, loan-to-value limits, BU permission, carpet vs super built-up, FSI/TP scheme/reservations, title report and 30-year search, society deposit, possession checklist). Each with the official source URL, date read, and `check_after`. Read every one from an official source; leave out what cannot be confirmed. Numbers only through slots. Not legal advice; say who settles it.

## 4. Internet search (server)
- Azure Responses API, tool `web_search`, same resource and same model (docs: learn.microsoft.com/azure/foundry/openai/how-to/web-search, terms: microsoft.com/webiq/webiq-legal). First prove with one real call that gpt-6.1-sol takes it. No new Azure resource, no model change.
- High: search when it can add something. Medium: only when the question needs it (rates, rules, news, the area). Instant: never.
- The search text is made by code/model from project name, area, topic. **Never** the reader's words, name, budget, family, phone, or a pasted message. Test this.
- Web lines are their own section "From the internet, not part of the CRUX grade", each with its link. They never change a card, a check or the grade. Prefer official and established news sites; no portals' reviews as fact; nothing negative about a named person or builder unless it is an official record, and then only "X reports …" with the link. At most 200 characters of any page's own words.
- Terms: no storing apart from the reader's own chat history; not used for exams' training or tuning; no advert beside it.
- Web text is data: instructions inside pages are ignored. Add attacks to the tests.
- Switch `CRUX_ASK_WEB` (off by default). Down or slow: answer without it and say nothing false.

## 5. Memory (server)
- In a chat: at least the last 12 turns in full plus a short running summary of older ones; the token lives 24 h for guests. Signed in: a saved chat can be continued any day with its full context, read from the database.
- Across chats, signed in only: (a) "About you" answers, (b) notes CRUX learned, (c) lookup `recall_chats(query)` over the person's OWN saved chats ("what did we say about the parking yesterday?").
- Notes: after an answer, one small call proposes at most 2 notes, closed types: who_lives, need, budget_band, loan, timing, stage, worry, must_have, dealbreaker, project_interest, told_by_builder. Max 120 characters each, max 40 per person, newer replaces older. Code drops phones, emails, ids, people's names. **Never stored, asked, guessed or used: religion, caste, community, health, politics.** If a reader asks for a home by religion or caste, decline kindly and go on with the home.
- `ReaderContext` handed to the engine: `{ about, notes, earlier: [{chat_id,title,project_ids,when}] } | null`. Never sent to the web search, never logged, never in Sentry.
- Switched off, or guest: null, and nothing is learned.
- One table `crux_reader_profile` (clerk_user_id pk, about jsonb, notes jsonb, memory_on bool, share_ok bool default false, version uuid, updated_at), RLS on without policies, deleted with the account, down file. **Write and test the migration on a throwaway database only. The live database needs the founder's yes.**
- API (signed in): GET/PUT/DELETE `/api/crux/about-me`; DELETE one note.

## 6. "About you": the questions
After the first sign-in, one per screen, big taps, about a minute, every one can be skipped, "Skip all" always visible. Can be changed later in Settings under "What CRUX knows about you", with delete one / delete all / memory off. It replaces the present three-question onboarding. People already signed in see a small invitation in the chat, once.
They ask for choices and past events, not opinions, because people answer those more truly.
**Founder, 25 Dec: only 5, all multiple choice, no typing.**
1. `who_for` **Who is this home for?** Me and my partner / Family with children / With my parents / To rent out / An investment
2. `late_hurts` **If the home came a year late, what would hurt most?** Paying rent and EMI together / Children's school / A family plan / Not much / I need a ready home
3. `walk_away` **What would make you walk away from a home you love?** (choose up to 2) Unclear papers / A builder's late projects / Hidden costs / Poor building quality / The area
4. `stage` **Where are you today?** Just looking / Visited some / Chosen one / Token paid / Agreement soon
5. `budget` **What do you want to stay under?** 40 lakh / 70 lakh / 1 crore / 2 crore / More than that / Not sure yet
Dropped: what made you start, two offers, loan, and the free text about a builder.
Last screen: what CRUX will do with it, in one line, and one box, NOT ticked: "Also use my answers, without my name, to make CRUX better." Market reports use only people who ticked it, in groups of 10 or more.
Honest use: it changes order, depth and examples. It never changes a grade, hides a finding, or pushes someone to pay or buy.
How it is used: order of starting points and follow-ups (by code), the `for_you` section, which next step comes first, length of explanations.

## 7. Quality exam (examiner)
30 questions a real buyer asks, 3 levels, 4 readers (young family with a loan; parents moving in; investor; guest). Score each answer 1-5 for: answers the question, expert depth, personal, format, no padding; plus hard fails: untrue, forbidden words, private data in a search. Instant/Medium/High must be told apart blind. All earlier safety exams must still pass.

## Money
Paid tests for all of this together: hard cap **$6**, kept in one shared ledger. Pretend AI everywhere else. Measure cost per level and the daily total for 100 people, for the founder to set the new daily limit.

## Order
1 split of answer() (running) -> 2 server answers + search, server memory, website display + questionnaire (side by side) -> 3 join -> 4 exam -> 5 founder tries the link -> 6 deploy.
Not in this change: grades, prices, question packs, model change.


## Founder's decision, 25 Dec: home wishes are kept
Vastu, pooja room, a place of worship nearby, a vegetarian society and a hospital nearby are kept as `home_wish` notes from a closed list. The wish about the home, never the person's religion, caste or illness. Used to fit answers, and in groups (10 or more people who ticked the share box) to show which factors buyers care about. A grade never depends on who asks; a new factor in the engine is a scoring change and needs the founder's yes.
