# Under the box in the hero: four ideas

Pictures: `<n>-computer.jpg`, `<n>-phone.jpg`; `-open-` shows the idea after one tap. `now-` is today's page. `overview.jpg` has all four.
In every idea a tap opens that project in the chat, and the box glides there as it does now.
The headline, the line under it, the light, the menu and the look of the box are unchanged. The headline sits a little higher or lower, because each idea has its own height.

## 1. The box opens
Under the box is one line: "Choose a project we have graded". Tap it, or tap the box, and the whole list comes out of the box; on a phone the box moves to the top so all six fit.

- **Best point:** nothing on the page to look untidy, and it stays the same with six projects or forty. Typing and choosing happen in one place.
- **Weak point:** no project name is seen under the box until someone taps.

## 2. One sentence
"See what we found on Gharana, Paradise Exotica or The Grand Serenity." The names are the links, and "Show others" puts three more in the same sentence.

- **Best point:** it reads like a person talking, and says what a visitor will get.
- **Weak point:** it takes three lines on a phone. One very long name makes it untidy, and forty projects take many taps.

## 3. One at a time
One project stands under the box, and it is the same one the example question in the box is about. It changes slowly by itself, stops when someone points at it or touches it, and "Show another" moves on.

- **Best point:** only one choice to make, and the question and the project explain each other.
- **Weak point:** it moves, and a visitor sees one project where there are many. Finding one of forty this way is slow.

## 4. A drawer that is always out
A list is joined to the bottom of the box: three projects, each with its name and area on one line. "Show others" changes the three, and the size stays the same.

- **Best point:** the clearest of the four. Real names are there at once, with the largest places to tap.
- **Weak point:** the heaviest. It takes attention from the headline, and on a small phone it fills the screen to the bottom edge.

## My recommendation: idea 1
Today's row looks bad because it puts loose names under a strong headline. Idea 1 takes them away and leaves one clear offer. A visitor who knows no name still has a way in, and the page will not need a new design when there are forty projects. If you want real names in view without a tap, take idea 2.

## Good to know
- To see them, from `apps/crux`: `node scripts/preview/six-projects.mjs /tmp/six`, then `PREVIEW_DATA=/tmp/six AGENT=stub NEXT_PUBLIC_CRUX_LIVE=1 scripts/preview/start.sh`, with the two Clerk test keys set. Open `http://crux.localhost:4601/?hero=1` (to `4`). Without `?hero=` it is today's page.
- The areas of Gharana, Scarlet Springs and Celestial Living in the pictures are invented. The other three are from our stored grades, and all say "Ahmedabad City". If most real rows say the same, the area helps nobody and should go from ideas 1 and 4.
- If the list is slow, its space is held. If it fails, the line says "Type the name of any Ahmedabad project to begin."
- "Show others" and a very long name can move the page a little in ideas 2, 3 and 4. The chosen idea needs a fix for that before it ships.
