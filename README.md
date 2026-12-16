# go figure!

A [LearnHarness](https://github.com/amosblomqvist/learnharness) plugin that puts a checked figure in the same card as its question, so you see the diagram before you answer.

[See all the templates and notes](https://gadmaj.github.io/go-figure/). Open a template to play it and change its values.

![A question about a lead-tin phase diagram, with the diagram in the same card above the answer options](docs/images/question.png)

## What happens

1. The tutor says which figure its question needs.
2. If your own course files have a diagram or photo that fits, that one is used unchanged, with its file and page.
3. Otherwise a fast model picks one of 87 templates and fills in the values. No model-written code runs.
4. A stronger model looks at the picture and sends it back if something is wrong or gives the answer away.
5. You get the question and its figure together. A figure usually takes about 5 seconds, and you can skip it. See the [benchmark](docs/benchmark.md).

If no figure passes the check, you get a question that works without one.

## Open provided notes

Each question has an arrow that opens what you would be given for that problem. Add your own formula sheet in settings as an HTML, PDF, Markdown, text or image file. The tutor can also offer 26 built-in notes, such as the periodic table, physical constants, the right-hand rule, complex numbers, derivatives and crystal structures.

![The right-hand rule note opened inside a question](docs/images/notes.png)

## After you answer

You can change the figure's values and see what happens. This stays locked until then, because it can give the answer away. To also play figures, turn on **Animated figures (experimental)** in settings. It is off by default because the frame rate can vary. The **Figures** button in the top bar keeps every figure, grouped by the sections of your plan.

![An answered question, with a Riemann sum playing in the Figures panel (animated figures turned on)](docs/images/after-answering.png)

## Install

You need LearnHarness 0.9.0 or later, with a Cheap model and a Vision model set in its settings.

1. Download `go-figure-0.1.0.zip` from [Releases](https://github.com/gadmaj/go-figure/releases).
2. In LearnHarness, open Settings, Community plugins and leave Restricted mode. Use the folder button next to Installed plugins to open the plugins folder.
3. Extract the ZIP there. You should now have `plugins/go-figure/dist/manifest.json`.
4. Refresh Installed plugins and turn on go figure!.

A short setup asks for your course folders, the sheets you are given in exams and which drawing libraries to use. You can change all of it later under Settings, go figure!.

## Drawing libraries

The built-in templates need nothing installed. go figure! can also draw with programs already on your computer:

| Library | Templates | Needs |
|---|---|---|
| Matplotlib | 6 | Python 3 with Matplotlib |
| MATLAB | 4 | MATLAB. Each figure takes about 20 seconds more |
| TikZ | 3 | LuaLaTeX with TikZ |

You can [add your own library](docs/libraries.md), or request one through a GitHub issue from settings.

## Good to know

- It works in teaching and placement questions asked by the tutor. LearnHarness's own quizzes and practice do not use it.
- Your files stay where they are. When a picture from them is used, it goes to the models you chose, and so do short captions while looking for one. The tutor can also read the sheets you add.
- HTML sheets open in a sealed frame that cannot reach the app or the internet, so they must be one self-contained page. Pictures and style sheets next to the file are included.
- Phase diagrams, creep curves and a few others are schematic between their labelled values.
- The templates are go figure!'s own drawings, played inside a [manim-web](https://github.com/maloyan/manim-web) scene. The Python version of Manim is not included.

## Develop

```sh
npm install
npm test                # templates, notes and server code
npm run build           # the plugin, in dist/
npm run site            # the gallery, in site-dist/
npm run package         # the release ZIP
```

`npm install` needs the LearnHarness plugin SDK in `.sdk/`. Build it from a LearnHarness checkout as its [plugin guide](https://github.com/amosblomqvist/learnharness/blob/main/docs/plugin-authoring.md) describes. `tests/native/flow.mjs` runs the whole question flow in a private copy of the app. How it is built is in [docs/design.md](docs/design.md).

## Licence

AGPL-3.0-only. See [LICENSE](LICENSE).
