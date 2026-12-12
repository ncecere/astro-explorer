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
