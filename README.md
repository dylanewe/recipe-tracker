# Mise

A personal recipe box for dishes worth making again. Built with SvelteKit, TypeScript, and MongoDB.

**Trusted local use only:** This is one shared notebook, with no accounts or authentication. Keep the app and MongoDB bound to loopback. Anyone who can reach the app can read and change the notebook. There are no bundled recipes in the recipe box, external fonts, or hosted services to configure.

## Start the notebook

Requires **Node.js 22.18+** (Node 24 LTS recommended), npm, and MongoDB 8. If you already run MongoDB locally on `127.0.0.1:27017`, skip the Docker command. Otherwise, with Docker running:

```sh
docker volume create mise-data
docker run --name mise-mongo --rm -d \
  -p 127.0.0.1:27017:27017 \
  -v mise-data:/data/db mongo:8.0
```

The named volume retains your recipes when the MongoDB container stops. If you already have a recipe volume, use its existing name instead of `mise-data` in both commands.

From the repository:

```sh
npm ci
cp .env.example .env
npm run dev -- --host 127.0.0.1
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Set `MONGODB_URI` and `MONGODB_DATABASE` in `.env` if you use a different local MongoDB address or database. Both variables are server-only. For a local run of the Node build instead, use:

```sh
npm run build
HOST=127.0.0.1 PORT=3000 ORIGIN=http://127.0.0.1:3000 node --env-file=.env build/index.js
```

## Cooking and editing

- Write ingredients as **amount, unit, ingredient**. Amounts accept decimals, fractions (`1/2`, `½`), and mixed numbers (`1 1/2`). Amount and unit are optional, so “salt to taste” can just be an ingredient name. On an ingredient row, Enter moves from amount → unit → name; Enter in a named row inserts a new row below. Use Ctrl+Enter (Cmd+Enter on macOS) to insert a step below.
- Use the main recipe, named components, or both. Example: list the shared ingredients in the main recipe and add components for mash and sauce. Components each have their own ingredients and steps. The editor needs JavaScript for structured rows.
- Adjust **Scale servings** while cooking. It scales measured ingredients in every group without changing units or the snapshot. Reset or reload to restore the original quantities.
- The first save is **v1.0**. Edit from any tab; a minor (default) or major save appends a snapshot numbered after the latest version, not after the source. You land on the version you just saved. A pin changes which snapshot opens from the recipe box, not what is latest or which version you're editing. Unpin to open the latest by default.
- If a save fails, keep the editor open. Your draft stays there while you fix validation errors or restart MongoDB and retry. Leaving a changed editor asks whether to discard your draft. Reloading or closing the tab uses the browser's own warning when supported; drafts aren't stored until you save.

## Design system and UI kit

Open **UI kit** in the recipe box footer or go straight to [`/ui-kit`](http://127.0.0.1:5173/ui-kit). It runs without MongoDB; all recipe examples reset on reload. Use the app’s **Dark mode** button to preview and retain either palette. To run only the kit from the Node build without recipe configuration:

```sh
npm run build
env -u MONGODB_URI -u MONGODB_DATABASE HOST=127.0.0.1 PORT=3000 ORIGIN=http://127.0.0.1:3000 node build/index.js
# Open http://127.0.0.1:3000/ui-kit
```

The header and browser tab share the chef’s hat in `static/mise.svg`. The layout bundles Oleo Script locally for the Mise wordmark (`.sn-wordmark`) and DM Sans for the rest of the interface.

The root layout imports `#lib/design-system/supper.css` and provides one `.sn-system` shell for every route. Use the shared primitives inside that shell; the `--sn-*` tokens follow the device’s `color-scheme` until the user explicitly chooses a theme. Outside the layout, import `supper.css`, wrap your UI in `.sn-system`, and provide DM Sans or let it fall back to the system sans.

```svelte
<script lang="ts">
  import Servings from '#lib/design-system/Servings.svelte';
  import Rating from '#lib/design-system/Rating.svelte';

  let servings = $state(4);
  let rating = $state(4.5);
</script>

<article class="sn-card">
  <h2 class="sn-title">Roasted carrots</h2>
  <Servings bind:value={servings} min={2} max={8} />
  <Rating bind:value={rating} clearable />
  <button type="button" class="sn-button sn-button--secondary">Show a tip</button>
</article>
```

- **Foundations:** `.sn-display`, `.sn-section-title`, `.sn-title`, `.sn-eyebrow`, `.sn-code` and `.sn-measure` style headings, utility text and tabular data. The kit names palette, `--sn-type-*`, `--sn-space-*`, `--sn-radius-*`, `--sn-elevation` and `--sn-focus-ring` tokens. Use semantic pairs such as `--sn-action` / `--sn-on-action` for custom surfaces.
- **Actions:** `.sn-button` is primary; add `--secondary`, `--quiet`, or `--destructive` (for example `.sn-button--quiet`). Add `.sn-button--icon` with an accessible name for an icon-only button. Use native `disabled`, and set both `disabled` and `aria-busy="true"` with a label that says what’s happening for an in-flight action. Guard the action in its handler as well.
- **Fields:** use a `.sn-field` wrapper, a `.sn-label` explicitly associated to an input, select or textarea with `.sn-control`, and `.sn-help` for supporting text. On error set `aria-invalid="true"`, connect the error with `aria-describedby`, and use `.sn-help--error` on that text. Use a fieldset and legend for grouped native radios or checkboxes, with `.sn-choices`, `.sn-choice`, and `.sn-choice-control` for their row, label and input.
- **Surfaces:** `.sn-card` is the base; add `.sn-card--recipe` with `.sn-recipe-head`, `.sn-recipe-body`, and `.sn-recipe-pane` to compose a recipe. Use `.sn-recipe-body--split` for the two-column recipe example. `.sn-tray` supplies a deep surface with citrus keyboard focus; add `.sn-recipe-pane--tray` to round the bottom of a method pane. Use `ol.sn-method` for numbered methods and `ul.sn-ingredient-list` with `.sn-ingredient` rows containing amount, unit, and name in that order. `.sn-ingredient--key` styles a decorative column key; `.sn-ingredient--flex` gives measurements and units more room in real recipes. Use explicit `role="list"` for these markerless lists and keep the step numbers readable. Add `.sn-badge--citrus`, `.sn-badge--success`, or `.sn-badge--version` to `.sn-badge` for metadata. Use `.sn-feedback` and its `--success` or `--error` variants for messages; use a status or alert region when a change needs to be announced.
- **Recipe controls:** bind `Servings` to an integer between `min` and `max` for a button-only counter. For direct entry, pass the effective `value` and `bind:text` to the raw input. Validate the text in the caller, pass `invalid` and `describedby` as needed, and scale from the original recipe using the effective count (the base yield when input is blank or invalid). Use `inputLabel` if the textbox needs its own name. Bind `Rating` to a value from `0` (no selection) to `5` in half-star steps. Its native radios support pointer selection and arrow keys; add `clearable` to return to `0`, or use `readonly` for a labeled, non-interactive score. Both editable controls accept a contextual `label`.

## Verify

```sh
npm ci
npm test
npm run check
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm test` runs Node’s test runner for validation, measurement parsing/scaling, and immutable history, pins, and concurrent edits against real MongoDB. `npm run test:e2e` builds and runs the actual Node app with Playwright on desktop and emulated phones in both color schemes. It exercises the recipe box, validation and focus (including overlong pasted text), mixed/plain/component recipes, version and pin controls, scaling, conflicting saves, drafts after canceled navigation or a MongoDB outage, and automated accessibility checks for list semantics and method order. The UI kit checks use a separate Node fixture with MongoDB unset and cover discovery, section navigation, theme persistence, keyboard and touch interactions, native form state, busy and validation states, and axe in both palettes.

The checks launch their own `mongod` processes on loopback with fresh temporary storage, independent of your `.env` and notebook. The first run downloads the MongoDB test binary and the Playwright browser. If your platform needs a different supported MongoDB test binary, set `MONGOMS_VERSION` or point `MONGOMS_SYSTEM_BINARY` to a compatible local `mongod`. On Linux, use `npx playwright install --with-deps chromium` when Chromium system libraries are missing.

Each recipe's history lives in a single MongoDB document so an append can check the latest version and save atomically. The app keeps all snapshots and refuses new snapshots rather than trimming history if a recipe reaches MongoDB’s document size limit. Back up the MongoDB database/volume to keep the notebook safe.
