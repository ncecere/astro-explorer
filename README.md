# Echofall

A single-player, third-person arcade flight game for desktop browsers with WebGL 2. Fight through six regions and eighteen waves. Build your ship between battles and choose a double upgrade in warp after each of the first five bosses.

![Echofall start screen](assets/title.jpg)

[View the opening battle in The Veil](assets/veil.jpg) · [Inspect the ship models](assets/fleet.jpg)

The model sheet shows the Skiff, Shrike and Dart across the top. Below them are the Wraith, Hornet and the core shared by the Bastion and regional bosses. The game adds fins, lights and rotating assemblies during combat.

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
docker load -i Echofall-1.3.0.tar
docker run -d --name echofall --restart unless-stopped -p 8080:8080 echofall:1.3.0
```

Choose one of these deployment methods. The container serves static files on port 8080 using unprivileged Nginx. It needs no accounts, database, API keys or persistent volumes. To share outside your network, route a dedicated HTTPS hostname through your existing reverse proxy to the container's port 8080. Host the game at the root of that hostname. Friends play independent runs and can compare their best scores with a shared link. Scores and preferences are saved per browser and site address.

## Play

Press Enter to start. The first campaign opens with a 43-second film. Skip with Esc, Enter, Space or a click. Replay it from the title menu with ▶. Reduced motion skips automatic playback. The question-mark button opens the controls and volume slider. The master volume starts at 32% and the music crossfades between pursuit and boss encounters.

| Control | Action |
| --- | --- |
| WASD, arrows or right-drag | Steer. Enable Invert pitch in Flight Controls to pull down to climb. |
| Space or left click | Fire |
| Hold R | Track for up to three seconds. Release and steer or land precise hits to recharge. |
| Shift / C | Boost / brake |
| Q / E | Roll left / right. Wait for Roll Ready before rolling again. |
| 1 / 2 / 3 | Choose an upgrade |
| Esc / M | Pause / mute |

The included score plays by default. In Flight controls, expand **Local soundtrack** to select your own licensed audio files by title. The title screen uses L’epopée by Gérald Olivieri. The regions rotate through Flesh, Turn It Up and Bricks by Soundroll, then Deviation by Evgeny Bardyuzha. Bosses and the opening film keep the original score. Missing files fall back to the included music. Tracks stay in this browser’s site storage and can be removed with **Restore original score**. No Uppbeat recordings are included in the release.

Connect a standard gamepad and press a button with the game in focus. Use localhost or HTTPS for controller access. Some browsers require a click or key press to enable sound. The active controller disconnecting pauses flight.

| Xbox / PlayStation | Action |
| --- | --- |
| Left stick | Fly, with the same pitch inversion setting as the keyboard |
| RT / R2 | Fire |
| LT / L2 | Track |
| LB and RB / L1 and R1 | Roll |
| A / Cross | Boost, confirm selection, skip film or countdown |
| B / Circle | Brake, go back or skip film |
| Y / Triangle | Mute during play |
| Menu / Options | Pause or resume |
| D-pad or left stick | Navigate menus and upgrades. Use left and right to change volume or graphics. |

Line up a target within 5° after 0.55 seconds without tracking. Gold brackets indicate a precise shot that deals 35% more damage and earns 50% more elimination points. Roll just before a projectile hits for 350 points. The daily challenge uses manual aiming, a shared UTC date, one region, a special rule and a separate best score.

Regular waves start at 12 enemies and build to 31. Reinforcements enter from alternating sides. The remaining count includes ships still inbound. Each boss calls in two escort flights, and you must defeat every escort to advance.

Eliminate opponents within four seconds of one another to build a multiplier. Watch for Overdrive, Shield Cell, Phase Cloak, Twin Shot, Time Bend and Double Score. Rolls pull pickups toward your ship faster. Time a roll through a shock ring to recover shield energy.

After a wave, select a module. After a region, select two levels of one module while traveling in warp. Press Enter to skip the three-second countdown. If you lose your ship, retry from the start of the region with the score and upgrades you brought into it.

## Local development

Use Node.js 22.12 or newer. Run `npm ci` and `npm run dev`. For the Mac launcher, double-click **Play Echofall.command**. For a static build, run `npm run build` and serve the contents of the generated dist directory.

With Google Chrome installed and the dev server running on port 5173, run `npm test`. The campaign test accelerates simulation between rendered frames. Separate Chrome tests cover both roll directions frame by frame, pitch inversion, audio, pause, daily mode, and the intro. Run `PASSIVE=1 node scripts/check.mjs` to test the old hold-to-win strategy. Run `node scripts/balance.mjs` for ten passive attempts, `RHYTHM=1 node scripts/balance.mjs` to alternate tracking and rolling on a timer, or `DAILY=1 node scripts/balance.mjs` for a manual-aim daily run. Use `npm run benchmark` for the opening battle and `BOSS=1 npm run benchmark` against the dev server for Helios. Set `URL=http://localhost:4173` for production startup measurements.

Rendered models and music are included. To rebuild the models, run Blender in separate background instances with `blender -b -P scripts/ship.py` and `blender -b -P scripts/fleet.py` from the project root. Both scripts reset the scene. After regenerating both sets of raw models, run `node scripts/pack.mjs` once to compress them.

The opening film uses a custom Blender cabinet, animated CRT graphics and the same compressed fleet, station and materials as the game. The offline renderer uses Chrome with Playwright, writes 1920×1080 frames to temporary folders, then FFmpeg assembles the film with the stereo score and subtitles. Install Blender 5.3, Chrome, FFmpeg with libx264 and libass, and Python with NumPy and SciPy. Run from the project root after rebuilding the models.

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/cabinet.py
node scripts/render-flight.mjs --arcade
node scripts/render-flight.mjs
python3 scripts/overture.py
sh scripts/encode-intro.sh
```

To regenerate the score and sound effects, run `python3 scripts/score.py` with NumPy, SciPy and lameenc installed.
