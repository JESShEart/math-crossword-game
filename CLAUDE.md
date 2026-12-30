# Cross My Math

A polished, single-player math crossword for the browser, based on Nick Hart's Math Crossword (Nick is Jesse's brother).

Read `docs/DESIGN.md` before changing rules, scoring, layout or progression: it holds the agreed decisions, the current status and the build order. `plan.md` is Jesse's original brief; don't edit it.

## Rules that are easy to get wrong
- Judge equations, never tiles. Never compare the board with the generator's answer: any arrangement that makes all 8 lines true wins.
- Judge a line only when all its numbers are filled.
- Powers and roots belong to the square, not the tile.
- Parentheses belong to the row, never a column, and always hold its middle two numbers (`IPuzzle.parens`).
- "Clean" is permanent per board: undo must not restore it.
- Tiles are placed by dragging, or by carrying them with the arrow keys and Space, never by typing a number into a square.
- Hints must work from the tiles already placed, since there may be several solutions.
- XP already earned is never taken away.

## Commands
- `npm run dev`: play at http://localhost:5173 (also on the LAN, for phones). `?tier=1`–`8`, `?board=1`–`5` (its place in a run) and `?seed=<n>` open a given board, which isn't saved and earns no XP; `?dev` adds the developer tools (the wrench in the corner, or the `` ` `` key), whose runs do count.
- `npm run lint`, `npm run typecheck`, `npm run test:run`, `npm run test:e2e` (uses the installed Chrome; saves screenshots in `test-results/`, so look at them after visual changes). They don't depend on each other, so run them in parallel.
- Before every commit, run lint, typecheck and the unit tests. Run browser tests only as needed: the related ones (`npm run test:e2e -- -g "<name>"`) when a change affects what they cover, all of them for something broad or risky (dragging, layout, saving), and none for wording or docs that no test checks. GitHub runs them all on every push, and a failure there stops the deploy.
- `npm run build`: a static folder in `dist/`.
- Every push to `main` deploys to https://jessheart.github.io/math-crossword-game/ (`.github/workflows/deploy.yml`), so what is committed should be ready to play.

- To look at something the tests don't cover, write a throwaway Playwright script in the repo root (so it finds the packages) that opens Jesse's running dev server, then delete it. Vite refuses a second dev server here, and Jesse's must not be stopped.

## Code
- `src/engine`: the rules, in plain TypeScript with no React or DOM, unit tested. All point values, hint costs and tiers are in `tuning.ts`.
- The version on the title screen is package.json's plus 0.0.1 for every commit since it was set (`vite.config.ts` counts them), so never raise the patch by hand. For a bigger step, run `npm version --no-git-tag-version <minor|major>` when Jesse asks; suggest it when a change seems to deserve one.
- `src/save.ts`: what goes in localStorage. `App.tsx` decides which screen shows, and holds the profile and the run.
- `src/user-interface`: React components (`name.component.tsx` with its `.css`) and helpers.
- The conventions come from Jesse's other projects, mainly `../rogue-like-deck-builder` (Dawnward), then `../hart` and `../visual-novel`. Look there for a pattern before inventing one.
- `layout.ts` works out where everything goes, and tiles are absolutely positioned from it, so any move (drop, undo, hint) slides by itself. Move a tile by changing the game state, never by animating it directly.
- A tile has two layers: `.tile` is only ever moved, and `.tile-face` does the tilt, squash, shake and hop. Add effects to the face.
- The tutorial is `<Game tutorial>` with the fixed board and notes in `src/engine/tutorial.ts`. Its test plays the guided moves, so keep the notes, moves and test in step.
- Boards come from a tier and a seed. Pass the random source in; don't call `Math.random` in the generator.
- Asset paths must be relative: the build may be served from any subfolder.
- Nick may reuse this code and is new to software, so prefer clear, plain code over clever abstractions.

## Interface
- **Buttons:** every button is a `<GameButton>` (lint enforces it): `primary` for a screen's main action, `plain` (white) for the way out of a question, `icon` for round ones (needs an `aria-label`), otherwise `standard`.
- **Tooltips:** spread `tip(text, title?)` onto an element; never use `title`. `TooltipLayer` shows it on hover, keyboard focus or long press.
- **Overlays:** put them on a `<Clipboard>`, as the pause and score panels are. It handles focus (which starts on the `primary` button, so never make that one destructive), Escape, the backdrop, the size and the paper sound. Buttons go in `buttons`, and an optional drawing in `picture`. For a yes or no, use `<ConfirmPanel>` (`discouraged` if the player shouldn't be nudged into it: that makes Keep playing the `primary` button). The tutorial's `<LessonCard>` is an exception: it is on yellow paper because it turns into the note at the bottom.
- **The math book** (`<MathBook>`) is the other overlay that isn't a clipboard. Each chapter in `bookChapters.ts` has exactly two pages in `book-pages.component.tsx`, so an open book shows one chapter. If a rule changes, change its page too.
- **Focus:** `focus-ring.css` draws the one ring. Don't write `:focus` or `outline` rules.
- **Changing screens:** go through `sweep` in `App.tsx`, which clears the table to the left first.
- Never show a state by colour alone; change the shape or add a mark too.
- Respect reduced motion (`reducedMotion()` in code, the media query in CSS).
- Size things on a tile in `em`: percentages of padding are taken from the whole table.
- localStorage keys start with `cross-my-math/`.

## Working here
- Leave `.idea/` uncommitted.
- Commit finished, checked work straight to `main`; no branches or pull requests for now. Jesse does the pushing, so never push.
- Keep `docs/DESIGN.md` current when a decision changes, including its status line.
- Jesse has to judge sound and drag feel by playing; say plainly when those are untested.
