# go figure!

A [LearnHarness](https://github.com/amosblomqvist/learnharness) plugin that puts a checked figure in the same card as its question, so you see the diagram before you answer.

**In development. There is no release to install yet.**

[See all the templates](https://gadmaj.github.io/go-figure/). Open one to play it and change its values.

## How it will work

1. The tutor describes the figure it wants.
2. If your own course files have a fitting diagram or photo, that is used unchanged, with its file and page.
3. Otherwise a fast model picks a template and fills in the values. It never writes code.
4. A stronger model looks at the picture and sends it back if something is wrong.
5. You get the question and its figure in one card.

The full plan is in [docs/design.md](docs/design.md).

## Templates

The templates cover materials, mechanics, physics, linear algebra, calculus, geometry, signals, machine learning, computer science and robotics. They are drawn by go figure! and played inside a [manim-web](https://github.com/maloyan/manim-web) scene. Labels are typeset with MathJax.

```sh
npm install
npm test            # every template with random valid values
npm run site        # build the gallery into site-dist/
```

## Licence

AGPL-3.0-only. See [LICENSE](LICENSE).
