# Echofall review loop

Record the release tag, commit, served bundle and test environment for each round. Keep scores for the shipped game separate from scores for local candidates. Ask Neon, Fable and Astra to score each category independently out of ten. The target is at least nine from every reviewer in every category.

| Category | What to check |
| --- | --- |
| Performance | Cold startup, frame pacing under load, late bosses and quality recovery |
| Graphics | Fleet silhouettes, scenery, lighting, effects, intro and visibility during rolls |
| Gameplay | Flight feel, control options, challenge, fair telegraphs and viable upgrade paths |
| Level design and variety | How each region changes navigation, objectives and tactics, and how those skills carry into its boss |
| Enemy design and variety | Silhouettes, roles, formations, counterplay, late introductions and distinct boss phases |
| Campaign length and pacing | Active flight per wave and boss, quiet stretches, repetition, difficulty spikes and replay value |
| HUD | Offscreen threats, contrast, status, targeting and visual clutter at different resolutions |
| Menus | Discovery, accessibility, navigation, responsive layouts, loading failures and controller focus |
| Sound design | Distinct cues, spatial positioning, warning clarity, mix balance and fatigue |
| Overall experience | Onboarding, memorable moments, retries and reasons to return |

For pacing, separate active flight from the intro, countdowns, refits, warp, pauses and retries. Record the number of attempts, skill or input method, and whether a time comes from a person, simulation or estimate. Flag stretches that need new decisions before recommending longer encounters.

Include evidence, untested areas, the most consequential issue and a way to verify each proposed fix. Mark audio scores provisional when listening is unavailable. Keep performance measurements separate from accelerated simulation. Repeat the checks on the next candidate and report remaining gaps.

From round 6 onward, verify soundtrack playback and volume controls without rating the music. Sound design still covers effects and the mix.

## Round reports

After each round, post the score table in chat and record it here. Include all ten current categories and one column per reviewer. Starting with the second complete round, add the change in each category's three-reviewer mean against the preceding round. Round the change to one decimal place. Keep missing scores pending. A category meets the target only when all three scores reach nine.

### Round 1 · shipped v1.3.1

Commit `e99bf480`, container bundle `index-R3xT5nBX.js`. All 21 game files matched a clean build from the tag. The three reviewers verified the updated fleet and 43-second film. Tests used desktop Chrome and scripted input. The audio scores are provisional because the reviewers did not listen directly.

| Category | Neon | Fable | Astra |
| --- | ---: | ---: | ---: |
| Performance | 9.5 | 9 | 8 |
| Graphics | 9 | 7.5 | 9 |
| Gameplay | 8.5 | 6.5 | 8 |
| Level design and variety | 5 | 5 | 6 |
| Enemy design and variety | 6.5 | 6.5 | 7.5 |
| Campaign length and pacing | 6 | 6 | 6.5 |
| HUD | 9 | 7.5 | 7 |
| Menus | 8.5 | 8 | 8 |
| Soundtrack | 4 | 6 | 7.5 |
| Sound design | 7.5 | 6.5 | 8 |
| Overall experience | 8.5 | 7 | 8 |

Three accelerated, deathless campaign runs on the release bundle recorded 8m58s, 9m19s and 9m28s in the play state, including wave clear delays. The measurement excludes the intro, countdowns, transit and upgrade decisions. Human completion time is unknown. Repeated elimination objectives, a roster that stopped growing in Icebound, and the stuck title sequencer were the main priorities for the next round.

### Round 2 · local candidate after v1.3.1

Preview bundle `index-DF3ZzNtG.js`. Changes are against the mean of the three release scores.

| Category | Neon | Fable | Astra | Mean change |
| --- | ---: | ---: | ---: | ---: |
| Performance | 9 | 8 | 9 | −0.2 |
| Graphics | 8 | 8 | 9 | −0.2 |
| Gameplay | 8 | 8.5 | 9 | +1.0 |
| Level design and variety | 8 | 7.5 | 8.5 | +2.7 |
| Enemy design and variety | 8 | 7.5 | 9 | +1.3 |
| Campaign length and pacing | 8 | 7.5 | 8.5 | +1.8 |
| HUD | 8 | 8.5 | 9 | +0.7 |
| Menus | 9 | 8 | 9 | +0.5 |
| Soundtrack | 7 | 7 | 8.5 | +1.7 |
| Sound design | 7 | 8 | 9 | +0.7 |
| Overall experience | 8 | 8 | 8.5 | +0.3 |

Fable did not benchmark performance. My Chrome tests on an M4 Pro measured 16.7 ms p95 in the production preview opening and 16.8 ms at Helios in development, both at 1080p. All audio scores are provisional. Scripted flight times ranged from 9m32s to 13m50s. Reviewers wanted distinct regional music and specialist silhouettes, combat consequences for gate decisions and more even boss pacing.

### Round 3 · local candidate before menu redesign

Preview bundle `index-qFHi5Fy8.js`. Changes are against the mean of round 2.

| Category | Neon | Fable | Astra | Mean change |
| --- | ---: | ---: | ---: | ---: |
| Performance | 9.5 | 9 | 9 | +0.5 |
| Graphics | 8.5 | 9 | 9 | +0.5 |
| Gameplay | 8.5 | 8.5 | 8.5 | 0 |
| Level design and variety | 8.5 | 8.5 | 9 | +0.7 |
| Enemy design and variety | 9 | 8 | 9 | +0.5 |
| Campaign length and pacing | 8 | 8 | 8.5 | +0.2 |
| HUD | 8 | 9 | 8.5 | 0 |
| Menus | 9 | 9 | 9.5 | +0.5 |
| Soundtrack | 7.5 | 8 | 8.5 | +0.5 |
| Sound design | 8 | 8 | 9 | +0.3 |
| Overall experience | 8.5 | 8.5 | 8.5 | +0.3 |

Audio ratings remain provisional. Reviewers used source inspection, scripted play and measurements. Key issues were manual selection losing priority to guards, narrow HUD overlap, repeated gate pacing and the shared boss theme.

### Round 4 · refit, title and pickup redesign

Preview bundle `index-BjCHeRXF.js`. Changes are against the mean of round 3.

| Category | Neon | Fable | Astra | Mean change |
| --- | ---: | ---: | ---: | ---: |
| Performance | 9.5 | 9 | 9 | 0 |
| Graphics | 9 | 9 | 9.5 | +0.3 |
| Gameplay | 8.5 | 8.5 | 8.5 | 0 |
| Level design and variety | 8.5 | 8.5 | 9 | 0 |
| Enemy design and variety | 9 | 8 | 9 | 0 |
| Campaign length and pacing | 8 | 8 | 8.5 | 0 |
| HUD | 8.5 | 8.5 | 9 | +0.2 |
| Menus | 8.5 | 9 | 9.5 | −0.2 |
| Soundtrack | 7.5 | 8 | 8.5 | 0 |
| Sound design | 8 | 8 | 9 | 0 |
| Overall experience | 8.5 | 8.5 | 9 | +0.2 |

Fable carried forward level, enemy and pacing scores. No reviewer auditioned the sound. Desktop and portrait checks covered title, controls, refits and early combat. Reviewers identified automatic pickup collection, wasted shield charge, clipped portrait wings, unclear chain rules and unsafe pause controls.

### Round 5 · contested gates, pickup choices and pause controls

Preview bundle `index-CauaxNLU.js` in desktop Chrome. Changes are against the mean of round 4.

| Category | Neon | Fable | Astra | Mean change |
| --- | ---: | ---: | ---: | ---: |
| Performance | 9.5 | 9 | 9 | 0 |
| Graphics | 9.5 | 9 | 9.5 | +0.2 |
| Gameplay | 9 | 8.5 | 9 | +0.3 |
| Level design and variety | 9 | 8.5 | 9 | +0.2 |
| Enemy design and variety | 9 | 8.5 | 9 | +0.2 |
| Campaign length and pacing | 8.5 | 8.5 | 8.5 | +0.3 |
| HUD | 9 | 8.5 | 9 | +0.2 |
| Menus | 9 | 9 | 9.5 | +0.2 |
| Soundtrack | 7.5 | 8 | 8.5 | 0 |
| Sound design | 8.5 | 8.5 | 9 | +0.3 |
| Overall experience | 9 | 8.5 | — | — |

Astra did not report an overall score. The audio ratings are provisional. The scripted campaign completed in 816 seconds of active flight. The reviews found an input leak on resume, a target-cycle conflict in contested gates and isolated final reinforcements.

### Round 6 · credits and contested gates

Local preview `index-C5QNQfeT.js`. Fable reached The Twins. Neon measured 16.8 ms p95 through Helios and a scripted 898 seconds of active flight. Audio scores are provisional.

| Category | Neon | Fable | Astra |
| --- | ---: | ---: | ---: |
| Performance | 9.5 | 9 | 9 |
| Graphics | 9.5 | 9 | 9.5 |
| Gameplay | 9 | 8.5 | 9 |
| Level design and variety | 9 | 8.5 | 9 |
| Enemy design and variety | 9 | 8.5 | 9 |
| Campaign length and pacing | 8.5 | 8.5 | 8.5 |
| HUD | 9 | 8.5 | 9 |
| Menus | 9 | 8.5 | 9.5 |
| Sound design | 8.5 | 8.5 | 9 |
| Overall experience | 9 | 8.5 | 9 |

### Round 7 · shipped v1.4.0

Container `index-5F_FAUXr.js` at `f11b84b`. Fable's keyboard script reported 19m19s including one death. The Nightfall hunt stalled when a Weaver healed its leader. Neon checked ten rolls across 869 frames without loss of visibility. Reviewers highlighted wing trails at full boost, warning clarity and a short Helios fight. Audio scores are provisional.

| Category | Neon | Fable | Astra |
| --- | ---: | ---: | ---: |
| Performance | 9.5 | 9 | 9 |
| Graphics | 9.5 | 8.5 | 9.5 |
| Gameplay | 9 | 8.5 | 9 |
| Level design and variety | 9 | 9 | 9 |
| Enemy design and variety | 9 | 8.5 | 9 |
| Campaign length and pacing | 8.5 | 8 | 8.5 |
| HUD | 9 | 8.5 | 9 |
| Menus | 9 | 9 | 9 |
| Sound design | 8.5 | 8 | 8.5 |
| Overall experience | 9 | 8.5 | 9 |

### Round 8 · rescue sequence and solid scenery

Local preview `index-aWWrtdYF.js`. Fable assessed code and test logs only. Audio scores are provisional. The scripted campaign took 1,114 seconds. The initial suite failed on an intermittent transparent WebGL readback. The subsequent separate runs verified the remaining scenarios. Reviewers found that enemy fire could cross scenery, glancing contact lost momentum and gates could award a bonus before crossing.

| Category | Neon | Fable | Astra |
| --- | ---: | ---: | ---: |
| Performance | 9 | 8.5 | 9 |
| Graphics | 9 | 9 | 9.5 |
| Gameplay | 8 | 8.5 | 9 |
| Level design and variety | 8.5 | 9 | 9 |
| Enemy design and variety | 8.5 | 8.5 | 9 |
| Campaign length and pacing | 8.5 | 8.5 | 8.5 |
| HUD | 9 | 8.5 | 9 |
| Menus | 9 | 9 | 9.5 |
| Sound design | 8.5 | 8.5 | 9 |
| Overall experience | 8.5 | 8.5 | 9 |

### Round 9 · cover, gate placement and flight pacing

Local preview `index-BKDhxT-e.js` on the M4 Pro. The scripted flight took 870 seconds. All three reviewers found that a wall could absorb a shot before a closer target. The inner gate light blocked valid entries and a pilot could enter from behind. Audio findings are provisional.

| Category | Neon | Fable | Astra |
| --- | ---: | ---: | ---: |
| Performance | 9 | 9 | 9 |
| Graphics | 9 | 9 | 9.5 |
| Gameplay | 8 | 9 | 9 |
| Level design and variety | 8.5 | 9 | 9 |
| Enemy design and variety | 8.5 | 8.5 | 9 |
| Campaign length and pacing | 8.5 | 8.5 | 9 |
| HUD | 8.5 | 8.5 | 9 |
| Menus | 9 | 9 | 9.5 |
| Sound design | 8.5 | 8.5 | 9 |
| Overall experience | 8.5 | 9 | 9 |

### Round 10 · steady chase and flight safety

Local preview `index-BrWJ6CKB.js` on the M4 Pro, before v1.5.0. Five scripted clears took 594–840 seconds of active flight. A high-damage build could end Cinder Queen in 13 seconds. All 16 suites passed after updating the gamepad focus test for new settings. Sound design scores are provisional. Δ is the change in the three-reviewer mean since round 9.

| Category | Neon | Fable | Astra | Δ |
| --- | ---: | ---: | ---: | ---: |
| Performance | 9.5 | 9 | 9 | +0.2 |
| Graphics | 9.5 | 9 | 9.5 | +0.2 |
| Gameplay | 9 | 8.5 | 9 | +0.2 |
| Level design and variety | 9 | 9 | 9 | +0.2 |
| Enemy design and variety | 9 | 8.5 | 9 | +0.2 |
| Campaign length and pacing | 8.5 | 8 | 8.5 | −0.2 |
| HUD | 8.5 | 9 | 9 | +0.2 |
| Menus | 9 | 9 | 9.5 | +0.2 |
| Sound design | 8.5 | 8.5 | 9 | 0.0 |
| Overall experience | 9 | 8.5 | 9 | 0.0 |

### Round 11 · HUD, pacing and controls

Local preview `index-CjQXuT57.js` on v1.5.0 (`c738452`) plus working-tree changes, M4 Pro. The 18-suite run used isolated dev sources. The production opening and simulated mid-Helios benchmark recorded 16.8 and 16.7 ms p95 respectively. No human timing or listening. The original scripted clear took 728 seconds. Repeat attempts with seeds 73, 131 and 911 cleared in 867, 589 and 758 seconds respectively, excluding refits, countdown and warp. A further instrumented run recorded 310 player and 68 enemy shots stopped by cover. The reviewers scored the original candidate before the subsequent proximity and notice fixes.

| Category | Neon | Fable | Astra | Δ |
| --- | ---: | ---: | ---: | ---: |
| Performance | 9 | 9 | 9 | −0.2 |
| Graphics | 9 | 9 | 9.5 | −0.2 |
| Gameplay | 9 | 9 | 9 | +0.2 |
| Level design and variety | 9 | 9 | 9 | 0.0 |
| Enemy design and variety | 8.5 | 8.5 | 9 | −0.2 |
| Campaign length and pacing | 8 | 8.5 | 9 | +0.2 |
| HUD | 8 | 9 | 8.5 | −0.3 |
| Menus | 8.5 | 9 | 9.5 | −0.2 |
| Sound design | 8.5 | 8.5 | 9 | 0.0 |
| Overall experience | 8.5 | 9 | 9 | 0.0 |

### Round 12 · compact HUD and boss cues

Local preview `index-Bj7LOMFg.js` on v1.5.0 (`c738452`) with uncommitted changes. The production smoke check and all 18 dev suites passed. Performance carried forward from round 11. Scripted runs using Pulse drive and Repair nanites cleared in 615 and 741 seconds of active flight. Seed 911 lost at The Twins after 534 seconds. Three repeats of 911 cleared in 707, 688 and 660 seconds, so a seed alone does not reproduce a flight. No human timing or listening. The very short landscape HUD, solo Twin cue, and warning lead time still needed work.

| Category | Neon | Fable | Astra | Δ |
| --- | ---: | ---: | ---: | ---: |
| Performance | 9 | 9 | 9 | 0.0 |
| Graphics | 9 | 9 | 9.5 | 0.0 |
| Gameplay | 9 | 9 | 9 | 0.0 |
| Level design and variety | 9 | 9 | 9 | 0.0 |
| Enemy design and variety | 8.5 | 8.5 | 9 | 0.0 |
| Campaign length and pacing | 8 | 8.5 | 9 | 0.0 |
| HUD | 9 | 9 | 8.5 | +0.3 |
| Menus | 9 | 9 | 9.5 | +0.2 |
| Sound design | 8.5 | 8.5 | 9 | 0.0 |
| Overall experience | 8.5 | 9 | 9 | 0.0 |

### Round 13 · Fury, reaction time and pacing

Local preview `index-DlWJQ1vH.js` on v1.5.0 (`c738452`) plus local changes. All 19 suites passed. Four simulated clears spanned 734–817 seconds, with the Queen outlasting Helios twice. There was no human play or listening. The M4 Pro opening measured 16.7 ms p95. The Helios capture ended in defeat, so its timing includes end-screen frames.

| Category | Neon | Fable | Astra | Δ |
| --- | ---: | ---: | ---: | ---: |
| Performance | 9 | 9 | 9 | 0.0 |
| Graphics | 9 | 9 | 9.5 | 0.0 |
| Gameplay | 9 | 9 | 9 | 0.0 |
| Level design and variety | 9 | 9 | 9 | 0.0 |
| Enemy design and variety | 9 | 8.5 | 8.5 | 0.0 |
| Campaign length and pacing | 8.5 | 8.5 | 9 | +0.2 |
| HUD | 8.5 | 8.5 | 9 | −0.2 |
| Menus | 9 | 9 | 9.5 | 0.0 |
| Sound design | 8.5 | 8.5 | 9 | 0.0 |
| Overall experience | 8.5 | 9 | 9 | 0.0 |

### Round 14 · Fury and compact HUD

Local preview `index-CyH12HLC.js` on v1.5.0 (`c738452`) plus local changes. On M4 Pro Chrome the opening and instrumented Helios stayed in combat for 480 frames each at 16.8 and 16.7 ms p95 respectively. All 19 suites passed. Seed 131 varied across runs, including a loss at Leviathan. The alternate Rapid cycling and Shield lattice run cleared in 1,014 seconds of simulated flight. Neon found left clipping at short viewport heights. No human timing or listening.

| Category | Neon | Fable | Astra | Δ |
| --- | ---: | ---: | ---: | ---: |
| Performance | 9 | 9 | 9 | 0.0 |
| Graphics | 9 | 9 | 9.5 | 0.0 |
| Gameplay | 9 | 9 | 9 | 0.0 |
| Level design and variety | 9 | 9 | 9 | 0.0 |
| Enemy design and variety | 9 | 9 | 9 | +0.3 |
| Campaign length and pacing | 8.5 | 8.5 | 9 | 0.0 |
| HUD | 8.5 | 9 | 9 | +0.2 |
| Menus | 9 | 9 | 9.5 | 0.0 |
| Sound design | 8.5 | 8.5 | 9 | 0.0 |
| Overall experience | 8.5 | 9 | 9 | 0.0 |

### Round 15 · Reproducible arenas and HUD boundaries

Local preview `index-BCWRmiY0.js` on v1.5.0 (`c738452`) plus changes. All 19 suites passed. On M4 Pro Chrome both 480-frame captures measured 16.7 ms p95. All 19 viewport checks passed in development and on the bundle. The same five seeds cleared on both scripted builds without retries. Default active flight was 606–777 seconds, alternate 675–1,035. The player subsequently reported that boss warnings were clear and comfortable during heavy firing on the round 15 preview. Reviewers did not listen directly. No timed human clear was reported.

| Category | Neon | Fable | Astra | Δ |
| --- | ---: | ---: | ---: | ---: |
| Performance | 9 | 9 | 9 | 0.0 |
| Graphics | 9 | 9 | 9.5 | 0.0 |
| Gameplay | 9 | 9 | 9 | 0.0 |
| Level design and variety | 9 | 9 | 9 | 0.0 |
| Enemy design and variety | 9 | 9 | 9 | 0.0 |
| Campaign length and pacing | 8.5 | 8.5 | 9 | 0.0 |
| HUD | 9 | 9 | 9 | +0.2 |
| Menus | 9 | 9 | 9.5 | 0.0 |
| Sound design | 8.5 | 8.5 | 9 | 0.0 |
| Overall experience | 8.5 | 8.5 | 9 | −0.2 |

### Round 16 · Solar relays and firing cadence

Local preview `index-DgBfFaBU.js` (runtime source `7bc8fede`). All 19 suites and 19 HUD sizes passed. Opening and active Helios benchmarks measured 16.8 ms p99 on M4 Pro Chrome. Five seeds cleared without retries on each scripted build. Active flight took 582–801 seconds with Pulse drive and Repair nanites, 554–720 with Rapid cycling and Shield lattice. Some bosses fell in under 20 seconds. No timed human clear was reported. After scoring, the player also described the revised critical-shield warning as clear and comfortable. The player approved release at this point and ended the review loop.

| Category | Neon | Fable | Astra | Δ |
| --- | ---: | ---: | ---: | ---: |
| Performance | 9 | 9 | 9 | 0.0 |
| Graphics | 9 | 9 | 9.5 | 0.0 |
| Gameplay | 9 | 9 | 9 | 0.0 |
| Level design and variety | 9 | 9 | 9 | 0.0 |
| Enemy design and variety | 9 | 9 | 9 | 0.0 |
| Campaign length and pacing | 8.5 | 8.5 | 9 | 0.0 |
| HUD | 9 | 9 | 9 | 0.0 |
| Menus | 9 | 9 | 9.5 | 0.0 |
| Sound design | 8.5 | 8.5 | 9 | 0.0 |
| Overall experience | 8.5 | 8.5 | 9 | 0.0 |
