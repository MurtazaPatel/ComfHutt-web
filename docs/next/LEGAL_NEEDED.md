# Wording needed in the privacy policy (proposal, not published)

> **26 December 2026, the founder decided:** no question to the visitor. PostHog runs unless a person switches it off ("Turn off usage tracking" at the foot of the page) or the browser asks not to be tracked. The privacy page says so. Sections 1 and 2 below about asking first are history. **For the lawyer:** is notice with a way out enough under the DPDP Act, and for visitors in the EU and UK?

The live privacy policy (`apps/crux/src/content/legal/privacy.ts` in the website) names chats, pasted messages, saved lists and AI providers.
It does not name what the better chat adds. Nobody has changed the legal page. **Memory and the internet section stay off until the founder has approved words for them.**

## Before `CRUX_ASK_MEMORY` is switched on
Proposed row in "What we collect and why":
> **What you tell CRUX about your home search:** five optional answers (who the home is for, what a delay would hurt, what would make you walk away, how far you are, your budget), and short notes CRUX makes from your saved chats, such as "wants covered parking". It may note a wish for the home, such as a pooja room or a hospital nearby. It does not note your religion, caste, community, health or politics.
> **Why:** to fit answers to you. When you ask what was said before, CRUX looks through your own saved chats. It never changes a grade. You can see, change and delete all of it, or switch it off, in Settings.
> **Basis:** your consent.

Proposed sentence on sharing with AI providers:
> With your question, the AI provider gets your five answers, some of these notes, and, when you ask about an earlier chat, the parts of it that fit.

Proposed sentence on keeping:
> Your answers and notes: until you delete them or close your account. Deleting a chat also deletes the notes made from it.

Only for people who tick the box:
> If you allow it, we count answers and home wishes together with those of others, without names, in groups of 10 or more.

## Before `CRUX_ASK_WEB` is switched on
> For some questions CRUX searches the internet through its AI provider. The search holds only a fixed subject, the project's name and area, and the date. It never holds your words or anything about you.

## For a lawyer to answer
- A wish for a mosque, a derasar or a hospital nearby can point to a religion or an illness, although neither is written down. Is consent by using the chat enough, or must it be asked for by itself?
- Memory is on by default for a signed-in person, and the last question screen and Settings say so. Is that enough under the Digital Personal Data Protection Act?

# Legal wording needed (proposals, nothing changed on the site)

The privacy page says today: "We do not use ... a third-party behavioural analytics tool." So the behaviour tool stays off until the founder and the lawyer agree on this.

## 1. Privacy page, "Cookies and analytics"
Take out "or a third-party behavioural analytics tool" and add:
> If you say yes, we use PostHog (EU cloud) to see how the site is used: pages opened, clicks, scrolling, and recordings of the page in which all text is hidden and the chat is an empty box. We never send it your words, chats, account or email. It sets no cookie. A random number is kept in your browser so that we can count returning visits, until you say no. It never runs on sign-in, Settings, saved projects or saved chats. If you say no, nothing is loaded. You can change your mind at any time at the foot of the page.

To decide: how long PostHog keeps it (proposal: 90 days for recordings, 12 months for counts), PostHog in the list of companies we use, a contract with them, and whether data may be kept in the EU.

## 2. The question to the visitor (in the code, English and Gujarati)
> May we see how you use CRUX? Clicks, scrolling and page views help us make it easier. Your words, chats and account are never included. PostHog, a company we would use, keeps this in the EU. CRUX works the same if you say no. [No] [Yes]

A person who reads Gujarati should check the Gujarati words.

## 3. Numbers about questions
Proposed for the privacy page:
> For each question we keep its time, length of the wait, cost, language, project and subject from a fixed list. We do not keep your words or who you are with it.

To decide: how long (proposal: 13 months).

## 4. Staff looking up an account
> When you ask us for help, a member of our staff can see whether you have an account, since when, and how many projects and chats it holds. They cannot read them. Each look is recorded.
