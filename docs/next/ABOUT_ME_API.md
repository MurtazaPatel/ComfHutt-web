# /api/crux/about-me — "What CRUX knows about you"

For the website. Server branch `ask/memory`. All addresses need a signed-in person (Clerk bearer token, as for `/api/crux/kept`).
Every answer has `Cache-Control: private, no-store`. Send and receive JSON.

## The shape: `AboutMe`
GET, PUT and both DELETEs all answer `200` with this whole object, so the page can simply replace what it holds.

```json
{
  "about": {
    "who_for": "family",
    "late_hurts": "school",
    "walk_away": ["papers", "late_builder"],
    "stage": "visited",
    "budget": null
  },
  "seen": true,
  "notes": [
    {
      "id": "0b8e2f0e-5a51-4a38-9a53-0d6d6f1f7a11",
      "type": "must_have",
      "text": "wants covered parking for two cars",
      "wish": null,
      "place": null,
      "project": { "id": "123", "name": "Fixture Heights", "available": true },
      "at": "2026-12-25T07:10:00.000Z"
    }
  ],
  "memory_on": true,
  "share_ok": false
}
```

- `about`: always all five keys. `null` = not answered or skipped. `walk_away` is `null` or a list of 1 or 2.
- `seen`: the questions were finished or skipped once, on any device. Show the questions or the invitation only while it is `false`.
- `notes`: newest first, at most 40, `text` at most 120 characters. Show `text` as plain text, never as HTML. The text is always in English, also for a Gujarati or Hindi reader; translate the label for `type`, not the text. `project` is `null` when the note is not about one project. `available: false` (and `name: null`) means the project is hidden now.
- A person who never saved anything gets all `null`, `seen: false`, `notes: []`, `memory_on: true`, `share_ok: false`. That is not an error.

Kinds of notes (`type`): `who_lives`, `need`, `budget_band`, `loan`, `timing`, `stage`, `worry`, `must_have`, `dealbreaker`, `project_interest`, `told_by_builder` (a claim by a builder or broker, not a fact: label it so), `home_wish`.

**Wishes** (`type: "home_wish"`): `wish` is a code, and `place` a second one for a place of worship. Both are `null` for every other kind. Write the words from the codes in the reader's language; `text` holds the English.

| `wish` | `text` |
|---|---|
| `vastu` | wants a home that follows vastu |
| `pooja_room` | wants a pooja or prayer room |
| `place_of_worship_nearby` | wants a … nearby; `place`: `temple`, `derasar`, `mosque`, `church`, `gurdwara`, `other` (= place of worship) |
| `vegetarian_society` | wants a vegetarian society |
| `hospital_nearby` | wants a hospital nearby |
| `step_free` | wants a lift or a ramp |

A wish is about the home. Never show it as something the person is ("Jain", "ill"), and never as something a project has.

## The five questions: keys and choices
| Key | Question | Choices, in order |
|---|---|---|
| `who_for` | Who is this home for? | `couple` Me and my partner · `family` Family with children · `parents` With my parents · `rent_out` To rent out · `invest` An investment |
| `late_hurts` | If the home came a year late, what would hurt most? | `rent_emi` Paying rent and EMI together · `school` Children's school · `family_plan` A family plan · `not_much` Not much · `need_ready` I need a ready home |
| `walk_away` (up to 2) | What would make you walk away from a home you love? | `papers` Unclear papers · `late_builder` A builder's late projects · `hidden_costs` Hidden costs · `quality` Poor building quality · `area` The area |
| `stage` | Where are you today? | `looking` Just looking · `visited` Visited some · `chosen` Chosen one · `token` Token paid · `agreement` Agreement soon |
| `budget` | What do you want to stay under? | `40l` 40 lakh · `70l` 70 lakh · `1cr` 1 crore · `2cr` 2 crore · `more` More than that · `not_sure` Not sure yet |

The server stores only the keys. The words, in every language, are the website's.
There is no free text. What a builder or broker said is **not** stored in the profile: put it in the paste box; it is kept only as a normal claim check, if the person sends it.

## GET /api/crux/about-me
→ `200 AboutMe`

## PUT /api/crux/about-me
Send only what changed. Everything is optional, but at least one field must be there.

```json
{ "about": { "stage": "token", "budget": null }, "seen": true, "memory_on": true, "share_ok": false }
```

- A key left out of `about` stays as it is. `null` (or `[]` for `walk_away`) clears it.
- So one screen can be saved at a time, or all at the end. Both work, and sending the same thing twice is harmless.
- "Skip all" = `{ "seen": true }`.
- Two devices: different fields both stay; for the same field the later write counts. There is no version to send and no conflict to handle.
- `share_ok` is the box on the last screen. It is **not ticked** by default; send `true` only when the person ticked it.
- An unknown key or choice → `400`, and nothing is written.

→ `200 AboutMe`

## Memory on and off
`PUT { "memory_on": false }`: from then on the assistant is given nothing about the person and learns nothing new. **Stored answers and notes stay**, and are still shown here, until the person deletes them. "Delete all" is a separate action; please say so beside the switch. Memory is on by default: the last question screen and Settings must say so plainly. Notes are learned only from saved chats: with chat saving off, or when an account has its 200 chats, there are no new ones. Switched on again, the stored ones are used again; questions asked while it was off never teach a note.

## DELETE /api/crux/about-me — "Delete all"
Clears the five answers and all notes, and unticks `share_ok`. `seen` and `memory_on` stay, so the person is not asked again and a switched-off memory stays off. Saved chats are separate: `DELETE /api/crux/chats`.
→ `200 AboutMe`

## DELETE /api/crux/about-me/notes/:id — delete one note
→ `200 AboutMe`, also when the note was already gone (for example deleted on another device).
Deleting one of the five answers = `PUT { "about": { "stage": null } }`.

## Deleting a chat also deletes its notes
`DELETE /api/crux/chats/:id` deletes that chat and every note CRUX learned from it. `DELETE /api/crux/chats` deletes all saved chats and every learned note. The five answers stay; they are deleted here.
- A note that came up in two chats is deleted with either one.
- `200` = the chat and its notes are gone. `503` = not finished: say it did not work and offer "Try again". On that retry a `404` means it is all gone, so treat it as done.
- Read `GET /api/crux/about-me` again after deleting a chat if the notes are on the screen.
- Text that is true: "This also deletes what CRUX learned from this chat."

## Errors
`{ "error": { "code", "message" } }`, as elsewhere in `/api/crux`:

| Status | Code | Meaning |
|---|---|---|
| 400 | `ABOUT_BAD_REQUEST` | Unknown key or choice, more than 2 for `walk_away`, or nothing to change |
| 401 | `UNAUTHORIZED` | Not signed in |
| 503 | `ABOUT_UNAVAILABLE` | Could not be reached; nothing was changed. Offer "Try again" |

## Continuing a saved chat
No new address: `POST /api/crux/chats/:id/continue` as before, on any day. Send the `thread` it returns with the next question.
