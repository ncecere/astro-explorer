# Echofall

A single-player, third-person arcade flight game for desktop browsers with WebGL 2. Fight through six regions and eighteen waves. Build your ship between battles and choose a double upgrade in warp after each of the first five bosses.

![Echofall start screen](assets/title.jpg)

## Run on a home lab

With Docker and Compose installed, build and serve the game from a checkout.

```sh
git clone https://github.com/ncecere/astro-explorer.git
cd astro-explorer
docker compose up -d --build
```

Open **http://localhost:8080** on the host or use its network address from another device. Set `ECHOFALL_PORT` before starting Compose to choose a different host port. To update, run `git pull --ff-only` and repeat the Compose command. Stop with `docker compose down`.

### Prebuilt image

Download the [release](https://github.com/ncecere/astro-explorer/releases/latest) for Linux AMD64 and ARM64. The same Docker archive contains both architectures. On a recent Docker installation, run the following from the download directory.

```sh
docker load -i Echofall-1.2.0.tar
docker run -d --name echofall --restart unless-stopped -p 8080:8080 echofall:1.2.0
```

Choose one of these deployment methods. The container serves static files on port 8080 using unprivileged Nginx. It needs no accounts, database, API keys or persistent volumes. To share outside your network, route a dedicated HTTPS hostname through your existing reverse proxy to the container's port 8080. Host the game at the root of that hostname. Friends play independent runs and can compare their best scores with a shared link. Scores and preferences are saved per browser and site address.

## Play

Press Enter to start. The first campaign opens with a 43-second Blender film. Skip with Esc, Enter, Space or a click. Replay it from the title menu with ▶. Reduced motion skips automatic playback. The question-mark button opens the controls and volume slider. The master volume starts at 32% and the music crossfades between pursuit and boss encounters.

| Control | Action |
| --- | --- |
| WASD, arrows or right-drag | Steer. Enable Invert pitch in Flight Controls to pull down to climb. |
| Space or left click | Fire |
| Hold R | Track for up to three seconds. Release and steer or land precise hits to recharge. |
| Shift / C | Boost / brake |
| Q / E | Roll left / right. Wait for Roll Ready before rolling again. |
| 1 / 2 / 3 | Choose an upgrade |
| Esc / M | Pause / mute |

Line up a target within 5° after 0.55 seconds without tracking. Gold brackets indicate a precise shot that deals 35% more damage and earns 50% more elimination points. Roll just before a projectile hits for 350 points. The daily challenge uses manual aiming, a shared UTC date, one region, a special rule and a separate best score.

Regular waves start at 12 enemies and build to 31. Reinforcements enter from alternating sides. The remaining count includes ships still inbound. Each boss calls in two escort flights, and you must defeat every escort to advance.

Eliminate opponents within four seconds of one another to build a multiplier. Watch for Overdrive, Shield Cell, Phase Cloak, Twin Shot, Time Bend and Double Score. Rolls pull pickups toward your ship faster. Time a roll through a shock ring to recover shield energy.

After a wave, select a module. After a region, select two levels of one module while traveling in warp. Press Enter to skip the three-second countdown. If you lose your ship, retry from the start of the region with the score and upgrades you brought into it.

## Local development

Use Node.js 22.12 or newer. Run `npm ci` and `npm run dev`. For the Mac launcher, double-click **Play Echofall.command**. For a static build, run `npm run build` and serve the contents of the generated dist directory.

With Google Chrome installed and the dev server running on port 5173, run `npm test`. The campaign test accelerates simulation between rendered frames. Separate Chrome tests cover both roll directions frame by frame, pitch inversion, audio, pause, daily mode, and the intro. Run `PASSIVE=1 node scripts/check.mjs` to test the old hold-to-win strategy. Run `node scripts/balance.mjs` for ten passive attempts, `RHYTHM=1 node scripts/balance.mjs` to alternate tracking and rolling on a timer, or `DAILY=1 node scripts/balance.mjs` for a manual-aim daily run. Use `npm run benchmark` for the opening battle and `BOSS=1 npm run benchmark` against the dev server for Helios. Set `URL=http://localhost:4173` for production startup measurements.

Rendered models and music are included. To rebuild the models, run Blender in separate background instances with `blender -b -P scripts/ship.py` and `blender -b -P scripts/fleet.py` from the project root. Both scripts reset the scene. After regenerating both sets of raw models, run `node scripts/pack.mjs` once to compress them.

The 43-second opening film is an original Blender animation with an embedded stereo score and subtitles. Regeneration requires Blender 5.3, FFmpeg with libx264 and libass, Python with NumPy and SciPy, and a few GB of temporary space. Run from the project root.

```sh
mkdir -p /tmp/echofall-models
ECHOFALL_MODELS=/tmp/echofall-models blender -b --factory-startup -P scripts/fleet.py
blender -b --factory-startup -P scripts/midnight.py -a
blender -b --factory-startup -P scripts/arcade.py -o /tmp/echofall-cabinet2/f -a
blender -b --factory-startup -P scripts/distress.py -a
blender -b --factory-startup -P scripts/intro.py -o /tmp/echofall-launch/f -a
blender -b --factory-startup -P scripts/sortie.py -a
python3 scripts/overture.py
sh scripts/encode-intro.sh
```

To regenerate the score and sound effects, run `python3 scripts/score.py` with NumPy, SciPy and lameenc installed.
