# @airunner/art-panel

Generation settings for AI image requests: version, model, scheduler, steps,
CFG scale, width, height, seed, negative prompt and image count. It is a
React component and also a custom element, `<airunner-art-settings>`, for
pages that have no React build.

The panel only collects settings. It does not send generation requests and
does not talk to a daemon. The host page reads the settings and includes
them in its own request. The setting names (`steps`, `cfg_scale`, `width`,
`height`, `seed`, `negative_prompt`, `model`, `version`, `scheduler`) match
the AI Runner `/api/v1/art/generate` payload, so they can be spread into it.

## Use it from a page without React

Build once, then serve `dist/airunner-art-panel.js` as a static file. It
bundles React and registers the element.

```html
<script src="/static/airunner-art-panel.js"></script>

<airunner-art-settings
  options-url="/api/art/options"
  storage-key="my-app-art-settings"
  hide-fields="scheduler num_images"></airunner-art-settings>

<script>
  const panel = document.querySelector("airunner-art-settings");
  panel.addEventListener("settings-change", (e) => console.log(e.detail));
  // Send panel.value with your generation request.
</script>
```

| Attribute | Meaning |
| --- | --- |
| `options-url` | Fetched with `GET`, same-origin credentials. Must return [options](#options-response). |
| `storage-key` | Remembers the settings in `localStorage` under this key. |
| `hide-fields` | Space- or comma-separated setting names to leave out of the panel. |

Property `value` reads or sets the settings. Property `options` sets the
options directly instead of using `options-url`. The `settings-change`
event carries the new settings in `detail`.

The panel starts from, in order: the remembered value, a value the host set,
`options.defaults`, then the built-in defaults. Setting `value` or changing a
field marks the value as chosen, and later `defaults` do not replace it.

The panel renders in a shadow root, so page CSS does not reach it. Colors
follow `prefers-color-scheme` unless the host sets `--aap-bg`, `--aap-fg`,
`--aap-muted`, `--aap-border`, `--aap-accent` or `--aap-radius` on the
element or an ancestor.

## Use it from React

```tsx
import { ArtSettingsPanel, reconcile, withDefaults } from "@airunner/art-panel";
import "@airunner/art-panel/style.css";

const [value, setValue] = useState(reconcile(withDefaults(null), options));

<ArtSettingsPanel options={options} value={value} onChange={setValue} />;
```

`react` and `react-dom` 19 are peer dependencies. Props: `options`, `value`,
`onChange`, and optionally `disabled`, `hidden` (setting names to leave out)
and `notice` (a status line, such as a loading or error message).

## Options response

```json
{
  "versions": [
    {
      "name": "Z-Image Turbo",
      "models": [{ "label": "My checkpoint", "value": "/path/or/id" }],
      "schedulers": [{ "label": "Euler", "value": "euler" }]
    }
  ],
  "defaults": { "steps": 8, "cfg_scale": 0 }
}
```

`defaults` is optional. A version may list `unsupported` setting names
(for example `["negative_prompt"]`); the panel hides those while that
version is selected. The shape of `versions` is the one the AI Runner
engine returns from `GET /api/v1/art/options`. Choosing a version resets the
model and scheduler to that version's first entry. A blank model or
scheduler is filled from the first entry of the selected version. A value the
host set that is not in the list is kept and shown.

## Build and test

```sh
npm install
npm test             # vitest
npm run typecheck
npm run build        # dist/index.js, style.css, *.d.ts, airunner-art-panel.js
```

In this repository, run these inside the client container:

```sh
docker compose --profile client run --rm --no-deps client \
  sh -c "cd /app/packages/art-panel && npm install && npm test && npm run build"
```

## Where it is used

- WXRQ's lecture scene editor embeds `dist/airunner-art-panel.js`.
- The `airunner-art` app does not use it yet. Its prompt panel keeps settings
  in canvas and tenant state, see `plans/embeddable-art-panel.md`.

The package is not published to npm yet.
