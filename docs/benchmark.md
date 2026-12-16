# Benchmark

Run on 16 December 2026 with version 0.1.0. Claude Haiku 5.5 drew at low thinking and Claude Sonnet 5.5 checked at medium thinking. Repeat it with your own key: `npx tsx tools/benchmark.ts out`.

## Making a figure

28 briefs, two of which no template covers on purpose. The second set of 14 was written after the first set had been used to improve the templates.

| | Result |
|---|---|
| Gave the expected result | 27 of 28 |
| First set, second set | 14 of 14, 13 of 14 |
| Time per figure, median | 4.7 s |
| Time per figure, longest | 11.7 s |
| Cost per figure, average | $0.0076 |
| Wrong figures caught by the checker | 5 of 5 |

The second set scored 11 of 14 the first time it was run. Its failures were then used to improve the templates too, so treat the number above as a best case. Results change a little from run to run. An earlier build gave 26 of 28 on the same briefs.

When no template fits or the checker keeps rejecting, the learner gets a question without a figure.

The five wrong figures had a wrong rule, a wrong count, a wrong temperature, the answer printed on them, and the wrong subject. Five is a small number, so this shows that the checker works, not how often it misses.

## In a real lesson

With Claude Sonnet 5.5 as the tutor in LearnHarness 0.9.0, a question with its figure was on screen 13 to 25 seconds after the request in most lessons. The figure took 3 to 9 seconds of that. Lessons where the first figure was rejected took up to 48 seconds.

## Playing

Playing is experimental and off by default. `tests/browser/fps.ts` played all 70 animated templates for up to 3 seconds each in headless Chromium, 760 pixels wide, and counted the frames. The screen limit was 60 frames per second.

| | Intel Iris Xe graphics | No graphics card |
|---|---|---|
| Median | 60 fps | 56 fps |
| Slowest template | 57 fps | 26 fps |
| Templates below 45 fps | 0 | 7 |
| Templates below 30 fps | 0 | 1 |

Without a graphics card, the player lowers the sharpness while a figure moves and restores it when it stops. Starting to play took up to 66 ms with the graphics card and 156 ms without. Other programs running at the same time lower these numbers: one earlier run dropped a template to 35 fps on the same graphics.
