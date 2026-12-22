# Puzzle World

**Puzzle World** is a colorful, offline-ready web hub featuring **15 fully playable cartoon puzzle games** designed for kids, families, and puzzle lovers on both mobile and desktop devices.

## Included Games

1. **Jigsaw Puzzle** — Drag or tap-to-swap colorful illustrated scenes into place.
2. **Sliding Number Puzzle** — Classic 3×3, 4×4, and 5×5 solvable tile sliding.
3. **Bubble Shooter** — Aim, bounce off walls, pop color clusters, and clear floating bubbles.
4. **Memory Matching Cards** — Flip and match charming illustrated card pairs.
5. **Block Puzzle** — Place colorful interlocking shapes to clear full rows and columns.
6. **Water Sort Puzzle** — Pour layered bright liquids between glass tubes to sort by color.
7. **Color Ball Sort** — Sort glossy bouncing balls across tubes with undo and extra-tube help.
8. **Maze Puzzle** — Navigate procedural mazes using touch, mouse, or keyboard arrows.
9. **Tic-Tac-Toe** — Play against a smart AI (scaling by difficulty) or a local 2-player friend.
10. **Number Merge 2048** — Slide and merge matching numbers toward the target tile.
11. **Connect the Colors** — Link matching colored dots with non-overlapping paths to fill the board.
12. **Shape Matching Puzzle** — Match colorful geometric shapes to their silhouettes.
13. **Sudoku** — Classic logic grid with generator, pencil notes, error highlight, and hints.
14. **Tile Match Puzzle** — Pick matching layered tiles into the dock to clear triples.
15. **Word Search Puzzle** — Find hidden themed words across horizontal, vertical, and diagonal directions.

## Key Features

- **No External APIs or API Keys Required** — Everything runs locally in your browser.
- **Difficulty Levels** — Easy, Medium, Hard, and Expert modes adapt every game.
- **Progress Saved Locally** — High scores, stars, unlocked levels, favorites, and audio settings persist in `localStorage`.
- **Sound Effects & Confetti** — Built-in Web Audio API sound effects (with Mute/Unmute) and celebration confetti.
- **Mobile, Tablet & Laptop Ready** — Responsive layouts, touch/mouse/keyboard controls, and fullscreen toggle.
- **Offline & Installable PWA** — Includes Web App Manifest, PNG icons (`180×180`, `192×192`, `512×512`, maskable `512×512`), service worker caching, and an in-app **Install App** button.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Deploy to GitHub Pages

1. Push this repository to GitHub with `main` as your default branch.
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Every push to `main` automatically runs `.github/workflows/deploy.yml`, builds the app into `dist/` using relative paths (`base: './'`), and publishes it to GitHub Pages.

## PWA Notes

After the first successful online load on HTTPS (such as GitHub Pages), the service worker caches the app shell and assets so you can launch and play offline. On Android/Chrome/Edge desktops, use the **Install App** button in the top bar; on iOS Safari, tap **Share → Add to Home Screen**.
