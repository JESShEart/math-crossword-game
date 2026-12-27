# Scoring ideas (work in progress)

Set aside on 2026-12-27, for later consideration. Nothing here is final.

- **Built, on this branch:** a first clearer tally ("50 each", "100 of 200", lost bonuses crossed out). The plan below would replace it.
- **Not built:** everything in the plan below. Its numbers are worked out on paper, and haven't been tried in play.
- **Decided:** no points shown on the board during play, since they'd come and go as lines are reworked. The scorecard shows only what was earned: no "of 600", no lost food, and no "with no mistakes" score.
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
- **Scorecard:** one line with a picture of each food won and the sum of their points. The pictures replace the label. Squashed food isn't shown, and with none won the line is left out. The equations through these squares count as ordinary clean ones.
- **Counting up:** the foods appear one at a time. Each pops in, a "+100" (or its own value) rises out of it and fades, and the line's sum goes up by that much. Each plays a slightly higher note than the last. Keep it quick, about a third of a second each, since it's seen after every board. A press skips it like the rest of the tally, and with reduced motion the food and the sum are just there.
- **Basket (an idea):** the run panel could show all the food collected in the run.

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
Only clean equations score. One that was ever wrong earns nothing and isn't listed, though it must still be fixed to finish the board. A tier 1, board 3 example where one mistake squashed the grapes:
- 7 clean equations: **700**
- (orange): **200**
- Time 1:20: **1,039**
- Board 3, ×1.5: **970**
- **Total: 2,909**

Rows with nothing in them are left out. There is always a time row, so solving a board always earns something.

### Points
- **Clean equation:** 100 (now 50, plus 25 for clean). Food adds its own points.
- **Time bonus:** at most 400 → 1,500. At a steady pace, it goes from about 15% of a perfect tier 1 run to about 35%.
- **How it shrinks:** `most × pace ÷ (pace + time)`, as now. It's half at the pace, a third at twice the pace and a quarter at three times, so it never reaches 0.
- **A fair pace for each tier:** today the pace is 3 minutes on every tier, so on hard tiers time hardly counts. I'd use 6 × the tier's hint time instead: 3:00 on tier 1, up to 9:00 on tier 8.
- **Mistakes still matter:** at a steady tier 1 pace, one on an ordinary equation costs about as much as 50 seconds, and one that also squashes the cherries about 95 seconds. Medals still go only by clean equations.
- **Ship clean-only scoring and the bigger time bonus together.** With today's time bonus, a tier 1 run with nothing clean would drop from 45 XP to 15. The food can go first on its own, since its values add only about 2% to a perfect run under today's scoring.

### XP
- 100 → 160 points for 1 XP, before the tier's weight. The costs of levels and the tier weights stay the same.
- Tier 1 at a steady pace: perfect 99 XP (now 100), half the equations clean and no food 54 (now 52), nothing clean 35 (now 45).
- Speed matters more: a perfect tier 1 run earns 111 when fast (now 106) and 88 when slow (now 96).
- Tier 8 at a steady pace: perfect 398 (now 372), nothing clean 141 (now 150).

### Changes
- `tuning.ts`, `game.ts`, `profile.ts`: the new numbers, the food, and scoring only clean equations.
- `score-panel.component.tsx` and `.css`: the new rows.
- Unit and browser tests, and `docs/DESIGN.md`. Check small phones, sideways and the CLEAN! stamp.
- No migration: saved XP and best runs stay as they are, so old bests will be easy to beat.

### Question for you
Is a third of the score enough for time? A maximum of 2,000 makes it about 40%, but then a quick wrong guess costs only about 35 seconds' worth. I'd start at 1,500, and you can tune it by playing.
