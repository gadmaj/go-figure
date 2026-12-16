# go figure!

A [LearnHarness](https://github.com/amosblomqvist/learnharness) plugin that puts a checked figure in the same card as its question, so you see the diagram before you answer.

[See the examples, templates and notes](https://gadmaj.github.io/go-figure/).

![A question about a lead-tin phase diagram, with the diagram in the same card above the answer options](docs/images/question.png)

## What happens

1. The tutor says which figure its question needs.
2. A fast model writes the drawing code for exactly that question. It can look at 209 examples and 87 templates, and at figures you already had in the same part of the course, but it draws a new one.
3. A stronger model looks at the picture and sends it back if something is wrong or gives the answer away.
4. You get the question and its figure together. A figure usually takes 10 to 20 seconds, and you can skip it. See the [benchmark](docs/benchmark.md).

If no figure passes the check, you get a question that works without one. The checker can miss a mistake, so if a figure looks wrong to you, ask the tutor about it.

## Diagrams from your own files

When a question comes from your problem sheet, slides or book, you do not get a screenshot of it. The stronger model reads the original first, even if it is a skewed photo. It lists everything the figure must keep and what would give the answer away, such as a solution written next to it. The fast model then draws a clean version, and the stronger model compares the two. The figure names the file and page it came from.

If the file is in one of your course folders, naming it in the chat is enough.

Photographs of real things are the exception. They are shown as they are, and you can turn that off with **Include photos**.

## What it can draw

Most of undergraduate and early graduate engineering, mathematics and statistics: mechanics, fluids, aerodynamics, thermodynamics, heat transfer, circuits, control, calculus, differential equations, numerical methods, optimization, graph theory, probability, statistics and more. [The full list of subjects and examples](docs/coverage.md).

## Open provided notes

Each question has an arrow that opens what you would be given for that problem. Add your own formula sheet in settings as an HTML, PDF, Markdown, text or image file. The tutor can also offer 26 built-in notes, such as the periodic table, physical constants, the right-hand rule, complex numbers, derivatives and crystal structures.

![The right-hand rule note opened inside a question](docs/images/notes.png)

## After you answer

You can change the figure's values and see what happens. This stays locked until then, because it can give the answer away. To also play figures, turn on **Animated figures (experimental)** in settings. It is off by default because the frame rate can vary. The **Figures** button in the top bar keeps every figure, grouped by the sections of your plan.

![An answered question, with a Riemann sum playing in the Figures panel (animated figures turned on)](docs/images/after-answering.png)

## Install

You need LearnHarness 0.9.0 or later, with a Cheap model and a Vision model set in its settings.

1. Download the newest ZIP from [Releases](https://github.com/gadmaj/go-figure/releases). This page describes 0.2.0, which is not released yet. Until then you can build it yourself with `npm run package`.
2. In LearnHarness, open Settings, Community plugins and leave Restricted mode. Use the folder button next to Installed plugins to open the plugins folder.
3. Extract the ZIP there. You should now have `plugins/go-figure/dist/manifest.json`.
4. Refresh Installed plugins and turn on go figure!.

A short setup asks for your course folders, the sheets you are given in exams and which drawing libraries to use. You can change all of it later under Settings, go figure!.

## Drawing libraries

The built-in drawing framework needs nothing installed. go figure! can also draw with programs already on your computer:

| Library | Templates | Needs |
|---|---|---|
| Matplotlib | 6 | Python 3 with Matplotlib |
| MATLAB | 4 | MATLAB. Each figure takes about 20 seconds more |
| TikZ | 3 | LuaLaTeX with TikZ |

You can [add your own library](docs/libraries.md), or request one through a GitHub issue from settings.

## Good to know

- It works in teaching and placement questions asked by the tutor. LearnHarness's own quizzes and practice do not use it.
- Your files stay where they are. When a page from them is used, its picture and text go to the models you chose, and so do short captions while looking for one. The tutor can also read the sheets you add.
- HTML sheets open in a sealed frame that cannot reach the app or the internet, so they must be one self-contained page. Pictures and style sheets next to the file are included.
- Drawing code from a model runs in a sealed engine. It cannot reach your files, the internet or the app. [How that works](docs/design.md#the-sealed-engine).
- Up to 12 drawings are kept on your computer for each part of a course, so that later figures can build on them. You can clear them in settings.
- Figures are [manim-web](https://github.com/maloyan/manim-web) scenes. The axes, engineering parts, labels and sharp output around it are go figure!'s own. The Python version of Manim is not included.

## Develop

```sh
npm install
npm test                # builds, then draws every example and template
npm run build           # the plugin, in dist/
npm run site            # the gallery, in site-dist/
npm run package         # the release ZIP
```

`npm install` needs the LearnHarness plugin SDK in `.sdk/`. Build it from a LearnHarness checkout as its [plugin guide](https://github.com/amosblomqvist/learnharness/blob/main/docs/plugin-authoring.md) describes. `tests/native/flow.mjs` runs the whole question flow in a private copy of the app. How it is built is in [docs/design.md](docs/design.md).

## Licence

AGPL-3.0-only. See [LICENSE](LICENSE).
