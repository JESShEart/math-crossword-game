# Cross My Math

A single-player number puzzle: part Scrabble, part solitaire, part sudoku. Drag wooden number tiles onto the board so that every row and column is a true equation.

**Status:** playable from start to finish: runs of 5 boards, levels that unlock harder tiers, and saving. See [docs/DESIGN.md](docs/DESIGN.md).

**Play it:** https://jessheart.github.io/math-crossword-game/

## Run it

You need [Node](https://nodejs.org) 20.19 or newer.

```
npm install
npm run dev
```

Then open http://localhost:5173. `npm run build` makes a plain static site in `dist/`.

Every push to `main` puts the game online, if its checks pass (`.github/workflows/deploy.yml`).

## Credit

Based on [Math Crossword](https://nickhart31.github.io/Hart-Math-Tools/math-crossword/) by Nick Hart, part of [Hart Math Tools](https://github.com/nickhart31/Hart-Math-Tools).

## License

[MIT](LICENSE). Use it for whatever you like.
