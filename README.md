# Dream Beat

A mobile-friendly drum-machine toy — tap the concentric rings to build a loop,
tap a dot to remove it, hit play.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173`, or expose to your phone on the same Wi-Fi with
`npm run dev -- --host` and visit the network URL Vite prints.

## How it works

- **Four concentric rings** — outer to inner: kick, snare, hi-hat, clap.
- **Tap a ring** at any angle to drop a beat (quantized to 16ths). Sound is
  determined by which ring you tapped.
- **Tap an existing dot** to remove it.
- **Play** — the big button in the center. A sweeping hand tracks the loop
  position; each dot flashes with an expanding ring-pulse when it fires.
- **Controls** — BPM slider, bars toggle (2 / 4 / 8), clear, share.

All sound is synthesized live with the Web Audio API — no samples, no network
calls. Works offline once loaded.

## Share

Hit the **Share** button and a link with your pattern is copied to your
clipboard (or handed to the native share sheet on mobile). Open the link in
any browser and the same pattern loads — the pattern is encoded as a
base64url-encoded JSON blob in the URL hash, so nothing is stored server-side.

URL shape: `https://dream-beat.vercel.app/#<base64url-encoded-pattern>`

## Tech

- Vite + React + TypeScript
- Tailwind CSS
- Framer Motion (dot flashes + ring-pulse animations)
- Native Web Audio API with a lookahead scheduler for tight timing

## Scripts

- `npm run dev` — start dev server
- `npm run build` — typecheck + production build
- `npm run typecheck` — tsc only
- `npm run preview` — serve the built output
