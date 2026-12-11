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
docker load -i Echofall-1.1.0.tar
docker run -d --name echofall --restart unless-stopped -p 8080:8080 echofall:1.1.0
```

Choose one of these deployment methods. The container serves static files on port 8080 using unprivileged Nginx. It needs no accounts, database, API keys or persistent volumes. To share outside your network, route a dedicated HTTPS hostname through your existing reverse proxy to the container's port 8080. Host the game at the root of that hostname. Friends play independent runs and can compare their best scores with a shared link. Scores and preferences are saved per browser and site address.

## Play

Press Enter to start. The question-mark button opens the controls and volume slider. The master volume starts at 32% and the music crossfades between pursuit and boss encounters.

| Control | Action |
| --- | --- |
| WASD, arrows or mouse drag | Steer |
| Space or mouse button | Fire |
| Hold R | Track the marked opponent |
| Shift / C | Boost / brake |
| Q / E | Roll left / right |
| 1 / 2 / 3 | Choose an upgrade |
| Esc / M | Pause / mute |

Regular waves start at 12 enemies and build to 31. Reinforcements enter from alternating sides. The remaining count includes ships still inbound. Each boss calls in two escort flights, and you must defeat every escort to advance.

Eliminate opponents within four seconds of one another to build a multiplier. Watch for Overdrive, Shield Cell, Phase Cloak, Twin Shot, Time Bend and Double Score. Rolls pull pickups toward your ship faster. Time a roll through a shock ring to recover shield energy.

After a wave, select a module. After a region, select two levels of one module while traveling in warp. A three-second countdown precedes the next fight. If you lose your ship, retry from the start of the region with the score and upgrades you brought into it.

## Local development

Use Node.js 22.12 or newer. Run `npm ci` and `npm run dev`. For the Mac launcher, double-click **Play Echofall.command**. For a static build, run `npm run build` and serve the contents of the generated dist directory.

With Google Chrome installed and the dev server running on port 5173, run `npm test`. The campaign test accelerates simulation between rendered frames. Separate browser tests cover volume, audio playback, the countdown and pause controls.

Rendered models and music are included. To rebuild the models, run Blender in separate background instances with `blender -b -P scripts/ship.py` and `blender -b -P scripts/fleet.py` from the project root. Both scripts reset the scene. To regenerate the score and sound effects, run `python3 scripts/score.py` with NumPy, SciPy and lameenc installed.
