# Beat Pocket

A mobile-friendly music game: tap a rhythm, arrange the beats, assign sounds.

## Run locally

```bash
cd music-game
npm install
npm run dev
```

Then open `http://localhost:5173` on your laptop, or expose to your phone on the
same Wi-Fi with `npm run dev -- --host` and visit the network URL Vite prints.

## How it works

- **Record** — tap anywhere on the pulsing circle. Each tap drops a kick drum at
  the current position in the loop (quantized to 16th notes). Adjust BPM and
  loop length at the top.
- **Arrange** — drag beats left/right to reposition them; tap a beat to change
  its sound (kick, snare, hi-hat, clap, or pentatonic notes C/D/E/G/A) or delete
  it.
- **Play** — loop your creation. The playhead sweeps across and beats flash as
  they fire.

All sound is synthesized live with the Web Audio API — no samples, no network
calls. Works offline once loaded.

## Tech

- Vite + React + TypeScript
- Tailwind CSS
- Framer Motion (drag + animations)
- Native Web Audio API with a lookahead scheduler for tight timing

## Moving this to its own GitHub repo

From the parent repo:

```bash
git subtree split --prefix=music-game -b beat-pocket-export
# Create an empty repo on GitHub, then:
git push <new-remote> beat-pocket-export:main
```

Or just copy the `music-game/` folder into a fresh directory and `git init`.

## Scripts

- `npm run dev` — start dev server
- `npm run build` — typecheck + production build
- `npm run typecheck` — tsc only
- `npm run preview` — serve the built output
