# best-flight-game-20261126-0057

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/mizuseii/best-flight-game-20261126-0057/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/mizuseii/best-flight-game-20261126-0057/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

**SKYFERRY — Island Air Mail:** fly the old mail ferry across the Merpati chain at golden hour. Seven islands, fourteen glowing rings, six contracts, three drifting storms and one paved runway. Deliver parcels low and slow over the mail beacons, thread the rings, land soft on the HOME runway — and mind the fuel gauge, because the sea does not forgive a glide.

**Repository owner:** [mizuseii](https://github.com/mizuseii)
**Intended public repo:** https://github.com/mizuseii/best-flight-game-20261126-0057
**License:** MIT

## The game

- **A real flight model:** throttle, pitch, lift, drag, gravity and a stall that drops the nose when you get slow. Speed is money on the Speed Trial and poison on a landing.
- **Fuel is a decision:** full throttle burns 2.6% a second; idle burns almost nothing. Land on the HOME runway or a grass strip to refuel and repair — or glide home on fumes.
- **Damage is a decision:** terrain strikes, sea ditchings, hard landings and storm cells all chip the hull. Gear-down soft landings pay +150 and restore you.
- **Six contracts, six different goals:** Mail Run (3 deliveries), Ring Rally (14 rings), Island Hopper (land on all 7 islands), Storm Rescue (cross 3 storm cells), Soft Touch (3 gear-down landings), Speed Trial (10 seconds over 180 kt). Finish all six to become Master Pilot.
- **Weather that fights back:** three storm cells drift across the chain with turbulence, rain and lightning. Crossing one pays +200 — if the hull holds.
- **Complete:** title screen with the contract board, pause, mute, flight-over and victory screens, best score kept in the browser, and a full WebAudio synth soundtrack — engine hum that follows the throttle, ring chimes, delivery dings, landing thuds and thunder. No audio files, no images, no network: every pixel and every sound is drawn and synthesized in code.
- **Instruments that look flown:** altitude, speed, heading and vertical speed on the HUD, plus a lit glass-cockpit panel with an attitude indicator, airspeed and altitude readouts, a compass tape, a throttle lever and gear/fuel/hull lamps.

## Controls

W/S throttle · Arrow keys pitch · G landing gear · Space airbrake · P pause · M mute · Enter start/restart · 1–6 track a contract. Mouse click also starts and restarts.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts
# game/ is on http://localhost:8080
```

## Screenshots

The four screenshots under `screenshots/` are real renders of the game's own code, staged deterministically — see `shots.json` for the scene each one shows (`?shot=menu|action|landing|storm` with a fixed seed replays the same frame). 1-action is the cover: mid-flight at 82% throttle chasing the next ring over the Kelapa strait.

## Handing it in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts` library. `MAKEFUN_OUTPUT_DIR` stands in for `/output` outside the grader.
