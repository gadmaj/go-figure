# go figure! 0.1.0 design

## Why
LearnHarness holds a finished figure until the open question is answered, so a learner
often answers a question about a diagram without seeing it. go figure! shows a checked
figure in the same card as its question.

## Decided by the owner
- A standalone plugin called "go figure!". `go-figure` is used only for IDs and the repo.
- The question waits for its checked figure. The wait shows progress and a skip button.
- Cheap model fills in the figure, stronger model reviews it, one round of fixes, then the
  stronger model corrects it, then a question without a figure.
- Multiple choice with confidence and "I don't know", and written answers.
- Templates only. No model-written code runs.
- Course material comes first. Without it, figures look like Manim and LaTeX output.
- A source index of diagrams and photos, with a setting for using real images.
- A figure library shared across sessions, shown in a side panel grouped by plan section.
- The learner picks libraries at first use, can add their own, and can open a pre-filled
  GitHub issue to submit or request one.
- Cheap and Vision slots by default, at low and medium thinking, changeable in settings.

## How it works
1. The tutor calls `go_figure_prepare` with a brief and the plan section. This is an
   ordinary plugin tool, so the lesson pauses while it runs.
2. If a source figure fits the brief, it is used unchanged, with its file and page.
3. Otherwise the drawer picks a template and returns JSON values. Values are checked
   against the template's schema and ranges before anything is drawn.
4. The template draws an SVG. All labels are LaTeX converted to paths, so the browser and
   the reviewer see the same picture.
5. The SVG becomes a PNG. The reviewer sees only the brief and the PNG, and approves it or
   lists fixes.
6. The tool returns a figure ID and the PNG, so the tutor sees the figure before writing
   the question and its answer.
7. The tutor calls `go_figure_check` or `go_figure_probe` with that ID.

Skip, a failed review, or no matching template returns a plain result telling the tutor to
ask a question that does not need a figure.

## Parts
| Part | Choice |
|---|---|
| Labels | MathJax, SVG paths |
| Stills | go figure! templates, SVG |
| Reviewer image | resvg, WebAssembly |
| PDF pages, text and images | MuPDF, WebAssembly |
| Animation | manim-web at double resolution, in the card |
| Dragging | JSXGraph, in the card |
| Optional local tools | Matplotlib, MATLAB, Manim, TikZ: fixed scripts, checked values only |

## Data
Figures, the source index and settings stay in the plugin's data folder. Pictures taken
from a learner's files are never added to the repository, a release or a GitHub issue.
Source folders are chosen by the learner in settings.

## Not in 0.1.0
Figures in built-in quizzes or practice, clicking a figure to answer, model-written code,
and downloading pictures from the web.

## Release checks
Unit tests for every template, a test of the question flow in a separate LearnHarness
profile, a benchmark with real models, and a check of the exact release ZIP.
