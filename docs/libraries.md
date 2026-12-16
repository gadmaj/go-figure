# Adding a drawing library

A library is a folder with a `library.json` file and one script for each template. The model only supplies values. go figure! checks them against your schema, then runs your script with them. No code from a model runs in a library. The code it writes for new figures runs only in the [sealed engine](design.md#the-sealed-engine).

Add the folder in LearnHarness under Settings, go figure!, Drawing libraries. Its scripts run with your permissions, so add only libraries you trust.

## library.json

```json
{
  "id": "my-charts",
  "name": "My charts",
  "description": "Bar charts drawn by Python.",
  "homepage": "https://example.com",
  "runner": "python",
  "requires": ["matplotlib"],
  "templates": [
    {
      "id": "bars",
      "title": "Bar chart",
      "subject": "signals",
      "use": "Compare up to eight named amounts.",
      "file": "bars.py",
      "schema": {
        "type": "object",
        "additionalProperties": false,
        "required": ["names", "amounts"],
        "properties": {
          "names": { "type": "array", "minItems": 2, "maxItems": 8, "items": { "type": "string", "maxLength": 20 } },
          "amounts": { "type": "array", "minItems": 2, "maxItems": 8, "items": { "type": "number", "minimum": 0, "maximum": 10000 } }
        }
      },
      "example": { "names": ["A", "B"], "amounts": [3, 5] }
    }
  ]
}
```

- `use` is what the model reads to choose a template. Say what the figure shows and when it fits.
- `schema` is JSON Schema. Give every number a range and every text a length, so a bad value is caught before your script runs.
- Add true/false values such as `showAnswer`, so a figure can leave out what the learner has to find.
- `requires` lists Python modules, or LaTeX packages for the `latex` runner.

## Scripts

| `runner` | Called as | Must do |
|---|---|---|
| `python` | `python3 -I script.py values.json figure.png` | Read the values, write the PNG |
| `node` | `node script.mjs values.json figure.png` | Read the values, write the PNG |
| `matlab` | `script('values.json', 'figure.png')` as a function | Read the values, write the PNG |
| `latex` | `lualatex figure.tex`, with `values.tex` next to it | `\input{values}` and make one page. Each value is a command: `length` becomes `\gflength` |

Draw at about 1520 × 1040 pixels on a `#111111` background, so your figures match the built-in ones. The folders in [`libraries/`](../libraries) are working examples.

A script has 60 seconds, or 120 for MATLAB. The learner's longest wait, 120 seconds unless changed, covers the whole figure.

## Sharing it

Your own library has a "Submit on GitHub" link in settings. It opens an issue with the details filled in. Attach the folder as a ZIP and name its licence. "Request a library on GitHub" asks for one you would like someone to make. Nothing is sent until you submit the issue.
