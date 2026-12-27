# Scoring ideas (work in progress)

Set aside on 2026-12-27, for later consideration. Nothing here is final.

- **Built, on this branch:** a first clearer tally ("50 each", "100 of 200", lost bonuses crossed out). The plan below would replace it.
- **Not built:** everything in the plan below. Its numbers are worked out on paper, and haven't been tried in play.
- **Decided:** no points shown on the board during play, since they'd come and go as lines are reworked. The ×2 and ×3 rows don't say "clean", since they have to be.
- **Still open:** whether the clock should count down. Claude suggested keeping it counting up, since nothing happens at zero, and showing the tier's pace on the scorecard instead: "Time 1:20, pace 3:00". The pace is when the time bonus is halved.

### Food instead of the ×2 and ×3 squares (the favorite, not final)
Each bonus square holds a food worth a fixed number of points. You win it if its row and column are never wrong, and it disappears if either one is. No board has two of the same.
- **Values:** cherries 100, orange 200, grapes 300, watermelon 400. Bigger food is worth more, and all four differ in color and shape. The watermelon needs redrawing as a chunky triangular slice, since the sketch below is too thin when small.
- **Boards:**
  1. cherries (100)
  2. cherries, orange (300)
  3. orange, grapes (500)
  4. cherries, orange, grapes (600)
  5. all four (1,000)
- **Tooltip:** just the value, such as "+100 points". Losing the food explains the rule by itself.
- **Losing it:** the food gets squashed as its line turns red, in place of the ×2 sticker floating up and popping. It flattens with a small splat of juice in its own color, then fades. With reduced motion it just disappears.
- **Sound:** a short, wet squish instead of the balloon pop. It has to stay clear of the thud for a wrong line. Jesse needs to judge it by ear.
- **Tutorial:** its third move is wrong on purpose, so a food on that square would be squashed in front of the player. A second food on the last square is then theirs to win. This matters most on phones, where tooltips need a long press.
- **Scorecard:** one line for all the food, with the lost ones crossed out, such as "300 of 600". It would replace the plan's ×2 and ×3 rows, whose equations would then count as ordinary clean ones.
- **Basket (an idea):** the run panel could show the food collected, out of 12 in a full run.
- **XP:** a perfect run would score about 7% less than in the plan below, so its points for each XP need adjusting to match.

### Other ideas for those squares
The trouble: "×2" doesn't say two times what, and on this board it can look like part of the math. Whatever replaces it could still be won only if its row and column are never wrong.
- **Flat points:** +200 and +400, which is what ×2 and ×3 add with the plan's values. Clear, but long for a small sticker.
- **Gems:** one or two, each worth 200.
- **Just two fruits,** cherries (200) and grapes (400). Of the others sketched, pineapple and banana blend into the tiles, and strawberry is a second red one.
- **Treasure chest or mystery box:** something to collect, whatever it's worth. But the scorecard would have to show the treasures, and how they build up is more abstract.
- **Multiplying the total or the time bonus:** unlikely. Board 5's four squares would stack to ×36.
- **Leaving them alone,** and letting the scorecard explain them.

![Seven fruit stickers at about the game's sizes](fruit-sketches.png)

---

## Plan: Clearer scorecard, rounder points, and time that matters more

### The scorecard
One row for each kind of equation. A tier 1, board 3 example where one mistake lost the ×3:
- 1 fixed, *50 each*: **50**
- 5 clean, *100 each*: **500**
- 2 with ×2, *200 each*: **400**
- Time 1:20: **1,039**
- Board 3, ×1.5: **995**
- **Total: 2,984**
- Small note below: *With no mistakes: 3,659*

Kinds with none are left out, so there are 4 equation rows at most (3 now). "Fixed" means it was wrong at some point. The note uses the same time and includes the multiplier; a clean board doesn't show it. It replaces "of 200" and the crossed-out bonuses.

### Points
- **Clean bonus:** 25 → 50. An equation is worth 50 fixed, 100 clean, 200 with ×2 and 300 with ×3.
- **Time bonus:** at most 400 → 1,500. At a steady pace, it goes from about 15% of a perfect tier 1 run to about 33%.
- **A fair pace for each tier:** today the time bonus halves after 3 minutes on every tier, so on hard tiers it hardly counts. I'd use 6 × the tier's hint time instead: 3:00 on tier 1, up to 9:00 on tier 8.
- **Mistakes still matter:** at a steady tier 1 pace, one on an ordinary equation costs about as much as 25 seconds, and one on a ×2 about 2 minutes. Medals still go only by clean equations.

### XP
- 100 → 170 points for 1 XP, before the tier's weight. The costs of levels and the tier weights stay the same.
- Perfect tier 1 run, steady pace: about 100 XP, as now. Fast: 111 (now 106). Slow: 89 (now 96).
- A messy run earns a bit more (about 60, now 52), and so does tier 8 (about 400, now 372).

### Changes
- `tuning.ts`, `game.ts`, `profile.ts`: the new numbers, the count of each kind, and the no-mistakes score.
- `score-panel.component.tsx` and `.css`: the new rows and the note.
- Unit and browser tests, and `docs/DESIGN.md`. Check small phones, sideways and the CLEAN! stamp.
- No migration: saved XP and best runs stay as they are, so old bests will be easy to beat.

### Question for you
Is a third of the score enough for time? A maximum of 2,000 makes it about 40%, but then a quick wrong guess costs only about 18 seconds' worth. I'd start at 1,500, and you can tune it by playing.
