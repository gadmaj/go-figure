# Benchmark

Run on 16 December 2026 with version 0.2.0. A model writes the drawing code for each brief, and Claude Sonnet 5.5 checks the picture at medium thinking. The drawing model used low thinking. All briefs and sheets are made up for this test.

## Making a figure

| Briefs | Drawn by | Figures | Approved first time | Median time | Longest | Cost each |
|---|---|---|---|---|---|---|
| 24 common course figures | Claude Haiku 5.5 | 24 of 24 | 22 | 10.5 s | 35.6 s | $0.010 |
| 16 subjects with no example | Claude Haiku 5.5 | 16 of 16 | 12 | 18.1 s | 54.7 s | $0.012 |
| 16 subjects with no example | Claude Sonnet 5.5 | 16 of 16 | 12 | 8.9 s | 27.8 s | $0.025 |
| 4 rough problem sheets, redrawn | Claude Haiku 5.5 | 4 of 4 | 3 | 20.9 s | 34.6 s | $0.042 |

"Figures" counts what the checker let through, which is not the same as correct. I also looked at every picture in these runs. I found no wrong content in them, but a few had an awkward label, a missing tick mark or a plain "m3" for m³.

How to read this:

- The examples were written after the 24 common briefs, so most of those have a close example. The 16 other subjects do not, and are the fairer test: a cam, an arch, a siphon, a psychrometric chart, a wing loading envelope, a transistor amplifier, a Smith chart, Stokes flow, a region in the complex plane, a Hopf bifurcation, Simpson's paradox, a control chart, norm balls, a Ferrers diagram, parallel transport and a multigrid cycle.
- The problem sheets are skewed, grey, low-resolution pictures with a neighbouring problem and a pencilled answer. The answers were left out of the new figures.
- Results change from run to run. The whole set was used to improve the prompts, so treat it as a good case.
- The two rows with other subjects were run before a few small last changes: a rule to compute the ends of straight lines, labels that keep clear of arrowheads, and corrected examples.

## What the checker misses

Twelve figures each got one planted mistake, such as a force pointing the wrong way, two swapped curves or a trajectory with the wrong range.

| | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| Planted mistakes caught | 12 of 12 | 12 of 12 | 12 of 12 |
| Unchanged figures rejected | 2 of 12 | 2 of 12 | 2 of 12 |

Earlier prompts caught 10 to 12. Five of the six rejections were right: one example did not show its angle properly, and another drew velocity profiles that did not fit the boundary layer. Both are corrected. The sixth was a false alarm about an arrow that pointed the right way.

It is not perfect on real drawings. During development it approved two wrong figures that I only found by eye: a water gate redrawn with a wall in front of it, and a Bode plot whose straight-line approximation fell too fast. The gate and the Bode lines were right in every later run, but similar mistakes can still get through.

## In a real lesson

With Claude Sonnet 5.5 as the tutor in LearnHarness 0.9.0, three new figures were on screen 17 to 26 seconds after the request. Two problems redrawn from a sheet in a course folder took 33 and 44 seconds. These are five lessons, so take them as examples.

## Drawing speed

Measured on a laptop with an Intel Iris Xe graphics chip.

| | Time |
|---|---|
| A still picture, median of 209 examples | 0.4 s |
| Moving a slider after the first time | 45 to 85 ms |
| Making a 3 to 4 second animation | 0.4 to 5 s, in the background |

Six animations were played in headless Chromium and the frames that reached the screen were counted. Each is made at 60 frames per second, or at 30 if it is too detailed for that.

| | Intel Iris Xe graphics | No graphics card |
|---|---|---|
| Three made at 60 fps | 60 fps | 56 to 60 fps |
| Three made at 30 fps | 30 fps | 30 fps |

A very detailed animation falls back to 24 frames per second, or is not offered. Playing stays experimental and off by default.

## Not tested yet

DeepSeek V4.1 Flash and other OpenCode models. The benchmark can use them through the `opencode` command, but the key on the test computer had expired, also for the free models. So no such run has ever finished, and the first one may show a problem in that part of the benchmark. With a working login:

```sh
npx tsx tools/benchmark.ts out opencode:opencode/deepseek-v4.1-flash anthropic/claude-sonnet-5-5 new
```

## Repeat it

```sh
npm run build
npx tsx tools/benchmark.ts out anthropic/claude-haiku-5-5 anthropic/claude-sonnet-5-5 all
npx tsx tools/bench/wrong.ts anthropic/claude-sonnet-5-5
npx tsx tools/films.ts films.json
```

The third argument is the checking model. The last one picks the briefs: `known`, `new`, `sheets` or `all`.
