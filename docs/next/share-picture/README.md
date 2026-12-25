# Share picture: three versions

Branch `fix/share-picture`, from `main`. Not merged, not deployed. 25 December 2026.

| File | Idea | Size |
|---|---|---|
| `1-night.png` | Dark forest, the brand's green light, a white grade card with four checks. **In the code.** | 176 KB (279 KB as the site draws it) |
| `2-day.png` | White and light green, the grade first, the line under it | 241 KB |
| `3-emerald.png` | A full green field, a question and its answer | 127 KB |

Chosen: 1. White on dark stands out most in a WhatsApp list, and it is the only one that shows the checks behind the letter.

All three: 1200x630, the locked line in Inter, one invented grade marked "Example", no row of letters. Everything stands in the
middle 600 px. Looked at in 300 px width and in a square from the middle at 158 and 80 px: the line and the letter stay readable;
at 80 px the word "Example" does not.

To choose another one: copy its function from `versions.tsx` into `apps/crux/src/app/opengraph-image.tsx`. To draw them again:
`node docs/next/share-picture/render.mjs apps/crux/src/assets/og`.

Added: two Inter font files with their open licence (`src/assets/og`), so drawing needs no other server. No package. The picture
of each project is unchanged. Run: type check, lint, four guards, build; the picture fetched from the built site (200, PNG).
Unit tests were not run on this branch: no tested file changed. WhatsApp keeps old pictures for some days after going live.
Go back: revert the commit.
