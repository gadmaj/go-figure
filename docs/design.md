# go figure! design

## Why
LearnHarness holds a finished figure until the open question is answered, so a learner often answers a question about a diagram without seeing it. go figure! shows a checked figure in the same card as its question.

## Decided by the owner
- A standalone plugin called "go figure!". `go-figure` is used only for IDs and the repo.
- The question waits for its checked figure. The wait shows progress, the time so far and a skip button.
- A new figure for each question, drawn by code that a fast model writes. Templates and examples are references, used only when they overlap with the request.
- A diagram from the learner's own files is never shown as a screenshot. It is read, redrawn as a clean figure and compared with the original. Only what gives away the answer is left out.
- A small local store of drawings already used in each part of the course, to be reworked.
- One round of fixes, then the stronger model corrects the figure, then a question without one.
- Multiple choice with confidence and "I don't know", and written answers.
- Playing figures is experimental and off by default, because the frame rate can vary.
- An "Open provided notes" arrow in every question card, with the learner's own sheets and built-in basics such as the periodic table and the right-hand rule.
- Figures are kept across sessions and shown in a side panel, grouped by plan section.
- The learner picks extra libraries at first use, can add their own, and can open a pre-filled GitHub issue to submit or request one.
- Cheap and Vision slots by default, at low and medium thinking, changeable in settings.

## How a figure is made
1. The tutor calls `go_figure_prepare` with a brief, the question, what must stay hidden and the plan section. It can name a file and page when the question comes from one. The lesson pauses while this plugin tool runs.
2. **Read the original**, only if there is one. The checking model, with more thinking, sees the page and lists what must be kept, what gives the answer away, how the parts sit, and which examples are close. A photograph is the exception: it is shown unchanged if the learner allows photos.
3. **Draw.** The fast model gets the brief, the framework reference, the closest examples, and up to two drawings from the same part of the course. With an original it also gets the list from step 2 and, if it can see pictures, the cut-out. It replies with JavaScript.
4. **Run.** The code runs in the sealed engine. An error goes back to the model with its line. Labels are moved off lines and off each other, and overlaps that remain go back once.
5. **Check.** The stronger model sees the finished picture and the brief, and the original if there is one. It also gets the numbers the code computed, and works them out itself. It approves, or lists what is wrong.
6. The tool returns a figure ID, the picture and the computed numbers, so the tutor writes the question and its answer from the real figure.
7. The tutor asks with a `go_figure_choice_*` or `go_figure_written_*` tool and that ID. If it forgets the ID, the question is sent back.

Skip or a failed check returns a plain result that tells the tutor to ask a question that does not need a figure.

## The drawing framework
Drawings are scenes of [manim-web](https://github.com/maloyan/manim-web). Its objects, groups, transforms and animations can be used directly. On top of it go figure! adds what a model needs to draw a course figure in a few lines:

- axes, plots, fields, contours and 3D views
- parts for mechanics, circuits, fluids, heat, networks and tables
- maths, statistics, root finding, differential equations and steam tables
- labels set by MathJax and placed by a layout check

manim-web normally draws through WebGL. go figure! turns its objects into vector paths instead, so a picture is sharp at any size and needs no graphics card. The WebGL shapes are not built at all, which halves the time for a still.

The model reads a short reference (`src/studio/reference.ts`) and up to three of the 209 examples in `src/studio/examples`. [What the examples cover](coverage.md).

## The sealed engine
Model-written code never runs in Node or in the app's window. It runs in QuickJS, a separate JavaScript engine compiled to WebAssembly, in its own worker thread.

- It has no files, network, timers, modules or Node functions. The only two functions from outside set a formula and look up a template.
- Every drawing gets a fresh engine, with limits on time, memory and size. A worker that does not answer is stopped from outside.
- Its output is treated as untrusted. Only path elements with numbers and colours in an exact form get through (`src/studio/body.ts`).
- Sliders and animations run there too. The app only receives finished paths and plays them on a canvas.

`tests/studio.test.ts` tries to get out, run forever, use up memory and smuggle markup through the built engine.

## Parts
| Part | Choice |
|---|---|
| Drawing | manim-web scenes, written as vector paths |
| Sealed engine | QuickJS in WebAssembly, in a worker thread |
| Labels | MathJax, as paths |
| Picture for the checker | resvg, WebAssembly |
| PDF pages, text and images | MuPDF, WebAssembly |
| Steam tables | computed with CoolProp when go figure! is built, stored as a small table |
| Own HTML sheets | sealed frame: no access to the app, files or network |
| Optional local tools | Matplotlib, MATLAB, TikZ: fixed scripts, checked values only |

## Data
Figures, used drawings, the source index and settings stay in the plugin's data folder. Up to 12 drawings are kept for each part of a course. Pictures taken from a learner's files are never added to the repository, a release or a GitHub issue. The learner chooses the source folders in settings.

## Limits
- The checker can miss a mistake. The [benchmark](benchmark.md) shows how often it did.
- Built-in LearnHarness quizzes and practice do not use go figure!.
- Clicking a figure to answer, pictures from the web and the Python version of Manim are not included.

## Release checks
Unit tests, every example and template drawn through the built plugin, the whole question flow in a separate LearnHarness profile, a benchmark with real models, and a check of the exact release ZIP.
