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
docker load -i Echofall-1.6.0.tar
docker run -d --name echofall --restart unless-stopped -p 8080:8080 echofall:1.6.0
```

Choose one of these deployment methods. The container serves static files on port 8080 using unprivileged Nginx. It needs no accounts, database, API keys or persistent volumes. To share outside your network, route a dedicated HTTPS hostname through your existing reverse proxy to the container's port 8080. Host the game at the root of that hostname. Friends play independent runs and can compare their best scores with a shared link. Scores and preferences are saved per browser and site address.

## Play

Press Enter to start. The first campaign opens with a 43-second 1080p60 film. Skip with Esc, Enter, Space or a click. Choose **Watch intro** at the upper right of the title screen to replay it at any time. Finishing or skipping a replay returns you to the title. Reduced motion skips automatic playback. The sliders button opens controls and separate master, music and effects sliders. The film follows master volume. The master volume starts at 32% and the music crossfades between pursuit and boss encounters.

| Control | Action |
| --- | --- |
| WASD, arrows or mouse | Steer. Click in flight to capture the mouse. Move to steer, click to fire and press Esc to release and pause. Adjust mouse sensitivity from 25% to 200% in Flight Controls or disable capture to use right-drag. Enable Invert pitch in Flight Controls to pull down to climb. |
| Space or left click | Fire |
| T | Cycle targets or switch between a gate and its escort |
| G | Skip an optional gate |
| Hold R | Track for up to three seconds. Release and turn toward a target or land precise hits to recharge. |
| Shift / C | Boost / brake |
| Q / E | Roll left / right. Wait for Roll Ready before rolling again. |
| 1 / 2 / 3 | Choose an upgrade |
| Esc / M | Pause / mute |

**Credits** on the title screen, pause menu and flight report lists the soundtrack, artists, sources and boss chapter links. The game includes an original score and opening film. To use your own recordings, open **Flight controls → Local soundtrack** and select files named after the tracks in Credits. Your browser stores the files locally. **Restore original score** clears the imported files and switches off the local pack. You can also import L’epopée, Flesh, Turn It Up, Bricks or Deviation as title and combat overrides.

For automatic playback on this computer, set `ECHOFALL_MUSIC` in an ignored `.env.local` file to the absolute path of a folder containing the eight tracks as `Title.m4a`. Vite serves those files only to localhost. The title uses Last Transmission, each region has a separate cue, and bosses start at six different chapter positions in High Stakes in the Stars. The mix streams through the music volume control. The opening film keeps its own score. The static build and Docker image contain no local recordings.

Connect a standard gamepad and press a button with the game in focus. Use localhost or HTTPS for controller access. Some browsers require a click or key press to enable sound. The active controller disconnecting pauses flight.

| Xbox / PlayStation | Action |
| --- | --- |
| Left stick | Fly, with the same pitch inversion setting as the keyboard |
| RT / R2 | Fire |
| LT / L2 | Track |
| X / Square | Cycle targets |
| R3 | Skip an optional gate |
| LB and RB / L1 and R1 | Roll |
| A / Cross | Boost, confirm selection, skip film or countdown |
| B / Circle | Brake, go back or skip film |
| Y / Triangle | Mute during play |
| Menu / Options | Pause or resume |
| D-pad or left stick | Navigate menus and upgrades. Use left and right to change volume or graphics. |

Line up a target within 5° after 0.55 seconds without tracking. Gold brackets indicate a precise shot that deals 35% more damage and earns 50% more elimination points. Roll just before a projectile hits for 350 points. The daily challenge uses manual aiming, a shared UTC date, one region, a special rule and a separate best score.

Chain three kills in The Veil to activate the relay. Bank away from incoming ice in Icebound and boost through solar fronts in Sunspire. Ember Reach and Nightfall open with hunts. Bring down the marked flight leader to scatter its escorts. In Jade Rift, hold out for evacuation. Each elimination cuts up to 1.5 seconds off the clock, with a minimum hold of 45 seconds. Weavers repair damaged fighters, Phantoms jump between flanks and Lancers fire fast volleys.

Asteroids, station hulls, ice spires and solid ring sections block flight. Brake before a collision to reduce damage. Open gaps remain navigable.

In each region’s second wave, gates appear between enemy formations. Line up the opening and follow the cue. Each successful crossing earns 1,200 points, grants an immediate reward and extends your bonus at the start of the boss fight. Missing or skipping a gate brings in the next formation without a bonus.

| Region | Flight challenge | Immediate reward | Boss bonus |
| --- | --- | --- | --- |
| The Veil | Fly through the cyan relay | 18 shield | Phase cloak |
| Ember Reach | Boost through the solar collector | Overdrive | Overdrive |
| Icebound | Steer through a moving gap between crystal spires | Time bend | Time bend |
| Jade Rift | Brake as you cross the green gate | Twin shot | Twin shot |
| Nightfall | Roll through the violet gate | Phase cloak | Phase cloak |
| Sunspire | Alternate boost and roll gates | Double score | Overdrive |

Each boss calls in two escort flights. Surviving escorts retreat when the last boss core falls. Destroy the Warden’s shield relays before attacking its core. The Cinder Queen reverses her spiral halfway through the fight. Bank or boost away from Leviathan’s projected dive. Weaken both Twins before destroying one, track Eclipse through phase shifts and destroy the marked solar relays after Helios loses its first and last armor plates. Get ready to roll as soon as the core opens.

Eliminate opponents within four seconds of one another to build a multiplier. Watch for Overdrive, Shield Cell, Phase Cloak, Twin Shot, Time Bend and Double Score. Rolls pull pickups toward your ship faster. Time a roll through a shock ring to recover shield energy.

After a wave, select a module. After a region, select two levels of one module while traveling in warp. Press Enter to skip the three-second countdown. If you lose your ship, retry from the current wave or boss with your banked score and upgrades. Retries affect your final rank.

## Local development

Use Node.js 22.12 or newer. Run `npm ci` and `npm run dev`. For the Mac launcher, double-click **Play Echofall.command**. For a static build, run `npm run build` and serve the contents of the generated dist directory.

With Google Chrome installed, run these checks from the repository root. The test runner starts a temporary loopback server for this checkout and shuts it down afterward. It uses the bundled music and leaves existing dev servers alone.

| Command | Coverage |
| --- | --- |
| `npm run verify` | Fast GitHub Actions checks for collisions, combat cover and HUD layout, then a production build and Chrome smoke test of the built files |
| `npm test -- properties` | 10,000 generated collision cases without a browser. Set `PROPERTY_SEED=42` to vary or reproduce the inputs |
| `npm test -- hud menus` | Run selected suites in order. A failure prints the command to rerun that suite |
| `npm test` | All suites, including simulated campaign and film playback |
| `URL=http://localhost:4173 node scripts/test.mjs` | Smoke test an already running production preview |

For the standalone scripts below, start `npm run dev` on port 5173. The campaign test accelerates simulation between rendered frames and reports flight time by wave and boss. See [the review rubric](REVIEW.md) for the ten current categories. Separate Chrome tests cover both roll directions frame by frame, pitch inversion, audio, pause, daily mode, and the intro. Run `PASSIVE=1 node scripts/check.mjs` to test the old hold-to-win strategy. Run `node scripts/balance.mjs` for ten passive attempts, `RHYTHM=1 node scripts/balance.mjs` to alternate tracking and rolling on a timer, `ZIGZAG=1 node scripts/balance.mjs` to test blind alternating steering, or `DAILY=1 node scripts/balance.mjs` for a manual-aim daily run. Use `npm run benchmark` for the opening battle and `BOSS=1 npm run benchmark` against the dev server for Helios. Set `URL=http://localhost:4173` for production startup measurements.

Rendered models and music are included. To rebuild the models, run Blender in separate background instances with `blender -b -P scripts/ship.py` and `blender -b -P scripts/fleet.py` from the project root. Both scripts reset the scene. After regenerating both sets of raw models, run `node scripts/pack.mjs` once to compress them.

The opening film uses a custom Blender cabinet, animated CRT graphics and the same compressed fleet, station and materials as the game. The opening theme “Quarter Signal” follows the cabinet call through launch and rescue. The flight check tests camera and ship clearance against the station and fleet at 60 Hz. The offline renderer uses Chrome with Playwright, writes 1920×1080 frames to temporary folders, then FFmpeg assembles the film with the stereo score and subtitles. Install Blender 5.3, Chrome, FFmpeg with libx264 and libass, and Python with NumPy and SciPy. Run from the project root after rebuilding the models.

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/cabinet.py
node scripts/render-flight.mjs --check
node scripts/render-flight.mjs --arcade
node scripts/render-flight.mjs
python3 scripts/overture.py
sh scripts/encode-intro.sh
```

To regenerate the score and sound effects, run `python3 scripts/score.py` with NumPy, SciPy and lameenc installed.
