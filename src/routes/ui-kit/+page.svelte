<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import Icon from '#lib/components/Icon.svelte';
  import Rating from '#lib/design-system/Rating.svelte';
  import Servings from '#lib/design-system/Servings.svelte';
  import { formatAmount, limits, parseServings } from '#lib/recipe.ts';

  const base = 4;
  const minServings = 2;
  const maxServings = 8;
  const ingredients = [
    { amount: 600, unit: 'g', name: 'Baby potatoes' },
    { amount: 2, unit: 'tbsp', name: 'Olive oil' },
    { amount: 1, unit: 'tsp', name: 'Lemon zest' },
    { amount: 2, unit: 'tbsp', name: 'Fresh dill' }
  ];
  const palette = [
    ['Porcelain', 'page'], ['Whiteware', 'surface'], ['Mist', 'inset'], ['Ink', 'text'],
    ['Slate', 'muted'], ['Divider', 'line'], ['Control edge', 'control-line'], ['Deep teal', 'tray'],
    ['Action teal', 'action'], ['Citrus', 'citrus'], ['Error', 'danger'], ['Success', 'success']
  ];
  const sizes = [
    ['Display', 'display', 'Lemon'], ['Section', 'section', 'Prep & taste'],
    ['Title', 'title', 'Fresh herbs'], ['Body', 'body', 'Roast until golden.'],
    ['Small', 'small', '25 minutes'], ['Caption', 'caption', 'SHEET PAN']
  ];
  const spaces = [[1, 4], [2, 8], [3, 12], [4, 16], [6, 24], [8, 32], [12, 48]];
  const courses = ['Side dish', 'Main course', 'Snack'];

  let servings = $state(base);
  let rating = $state(4.5);
  let editableRating = $state(3.5);
  let typedServings = $state(String(base));
  const parsedServings = $derived(parseServings(typedServings));
  const invalidServings = $derived(typedServings !== '' && parsedServings === null);
  let course = $state(courses[0]);
  let title = $state('');
  let notes = $state('Finish with dill just before serving.');
  let method = $state('Oven');
  let keepSkin = $state(true);
  let titleField: HTMLInputElement;
  let titleError = $state(false);
  let formMessage = $state('');
  let busy = $state(false);
  let saved = $state(0);
  let actionMessage = $state('Choose an action to try it.');
  let timer: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => clearTimeout(timer));

  function saveSample() {
    if (busy) return;
    busy = true;
    actionMessage = 'Saving the sample locally…';
    timer = setTimeout(() => {
      busy = false;
      saved += 1;
      actionMessage = `Sample saved ${saved} ${saved === 1 ? 'time' : 'times'} in this demo.`;
    }, 1000);
  }

  async function checkTitle(event: SubmitEvent) {
    event.preventDefault();
    titleError = !title.trim();
    formMessage = titleError ? '' : `“${title.trim()}” is ready to use.`;
    if (titleError) {
      await tick();
      titleField.focus();
    }
  }
</script>

<svelte:head>
  <title>Kitchen workbench · Mise UI kit</title>
  <meta name="description" content="Explore the reusable Mise design system with a hands-on recipe and live controls." />
</svelte:head>

<header class="intro">
  <div>
    <p class="sn-eyebrow kit-kicker"><span></span> Mise / UI kit</p>
    <h1 class="sn-display">Kitchen workbench</h1>
    <p class="intro-copy">A live design system for cooking and keeping recipes.</p>
  </div>
  <nav class="section-nav" aria-label="UI kit sections">
    <a href="#recipe">Recipe</a>
    <a href="#foundations">Foundations</a>
    <a href="#actions">Actions</a>
    <a href="#fields">Fields</a>
    <a href="#surfaces">Surfaces</a>
  </nav>
</header>

<section class="recipe-demo" id="recipe" tabindex="-1" aria-labelledby="sample-title">
  <article class="sn-card sn-card--recipe">
    <header class="sn-recipe-head sample-head">
      <p class="sn-eyebrow sample-kicker"><Icon name="bowl" size={17} /> Live recipe · 30 min</p>
      <span class="sn-badge sn-badge--citrus sn-badge--version"><Icon name="layers" size={14} /><span aria-hidden="true">v1.2</span><span class="sn-visually-hidden">Recipe version 1.2</span></span>
      <div class="sample-name">
        <h2 class="sn-section-title" id="sample-title">Lemon &amp; dill potatoes</h2>
        <p class="sample-description">Crisp edges, soft centers, and a bright shower of dill.</p>
      </div>
    </header>
    <div class="sn-recipe-body sn-recipe-body--split">
      <div class="sn-recipe-pane">
        <div class="ingredient-head">
          <h3 class="sn-title">Ingredients</h3>
          <div class="serving-tools">
            <span class="sn-label" aria-hidden="true">Servings</span>
            <Servings bind:value={servings} min={minServings} max={maxServings} />
          </div>
        </div>
        <div class="sn-ingredient sn-ingredient--key sn-eyebrow" aria-hidden="true"><span>Qty</span><span>Unit</span><span>Ingredient</span></div>
        <ul class="sn-ingredient-list" role="list" aria-label="Ingredients">
          {#each ingredients as { amount, unit, name } (name)}
            <li class="sn-ingredient"><span>{formatAmount(amount * servings / base)}</span> <span>{unit}</span> <span>{name}</span></li>
          {/each}
        </ul>
      </div>
      <div class="sn-recipe-pane sn-recipe-pane--tray sn-tray tasting-pane">
        <h3 class="sn-title">Prep &amp; taste</h3>
        <ol class="sn-method" role="list">
          <li><span>1</span><p>Coat halved potatoes with oil and roast at 220°C until crisp.</p></li>
          <li><span>2</span><p>Toss with lemon zest and dill while warm.</p></li>
        </ol>
        <div class="tasting">
          <Rating bind:value={rating} />
          <output class="rating-value sn-measure" aria-label="Current tasting score">{rating.toFixed(1)} <span>/ 5</span></output>
        </div>
      </div>
    </div>
  </article>
  <p class="sample-caption"><span class="sn-code">.sn-card--recipe · .sn-ingredient · Servings.svelte · Rating.svelte · .sn-badge--version</span><span>Try a different serving size or score. Nothing is stored.</span></p>
</section>

<section class="spec-section" id="foundations" tabindex="-1" aria-labelledby="foundations-title">
  <header class="spec-heading">
    <p class="sn-eyebrow">Materials</p>
    <h2 class="sn-section-title" id="foundations-title">Foundations</h2>
    <p>Cool porcelain for reading, teal for doing, and citrus for a well-placed mark.</p>
    <code class="sn-code">.sn-system · --sn-*</code>
  </header>
  <div class="spec-content">
    <div class="palette" aria-label="Color tokens" role="group">
      {#each palette as [name, token] (token)}
        <div><span class="swatch" style:background={`var(--sn-${token})`}></span><strong>{name}</strong><code class="sn-code">--sn-{token}</code></div>
      {/each}
    </div>
    <div class="foundation-detail">
      <div class="type-spec">
        <h3 class="sn-title">Type scale</h3>
        <p class="sn-help">Oleo Script for the wordmark. DM Sans for reading. Mono for labels. Tabular numerals for amounts.</p>
        <ul role="list">
          <li><code class="sn-code">.sn-wordmark</code><span class="sn-wordmark">Mise</span></li>
          {#each sizes as [name, token, sample] (token)}
            <li><code class="sn-code">--sn-type-{token}</code><span class={`type-${token}`} style:font-size={`var(--sn-type-${token})`}>{sample}<span class="sn-visually-hidden"> ({name})</span></span></li>
          {/each}
          <li><code class="sn-code">.sn-measure</code><span class="sn-measure">125.5 · 250.0 · 375.5</span></li>
        </ul>
      </div>
      <div class="dimensions-spec">
        <h3 class="sn-title">Space &amp; shape</h3>
        <div class="space-list">
          {#each spaces as [step, pixels] (step)}
            <div><code class="sn-code">--sn-space-{step}</code><span class="space-mark" style:width={`var(--sn-space-${step})`}></span><span class="sn-measure">{pixels} px</span></div>
          {/each}
        </div>
        <div class="shape-list">
          {#each ['field', 'card', 'pill'] as radius (radius)}
            <span style:border-radius={`var(--sn-radius-${radius})`}><code class="sn-code">--sn-radius-{radius}</code></span>
          {/each}
          <span class="elevation"><code class="sn-code">--sn-elevation</code></span>
          <a class="focus-sample" href="#actions"><code class="sn-code">--sn-focus-ring</code><span>Tab here to see focus</span></a>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="spec-section" id="actions" tabindex="-1" aria-labelledby="actions-title">
  <header class="spec-heading">
    <p class="sn-eyebrow">Controls</p>
    <h2 class="sn-section-title" id="actions-title">Actions</h2>
    <p>Use a filled button for the main action. Keep supporting actions quiet.</p>
    <code class="sn-code">.sn-button</code>
  </header>
  <div class="spec-content action-spec">
    <div class="button-line">
      <div><button type="button" class="sn-button" disabled={busy} aria-busy={busy} onclick={saveSample}>{busy ? 'Saving sample…' : 'Save sample'}</button><code class="sn-code">Primary / busy</code></div>
      <div><button type="button" class="sn-button sn-button--secondary" onclick={() => { actionMessage = 'Use the serving controls to scale the sample.'; }}>Show a tip</button><code class="sn-code">.sn-button--secondary</code></div>
      <div><button type="button" class="sn-button sn-button--quiet" onclick={() => { servings = base; rating = 4.5; actionMessage = 'Recipe example reset.'; }}>Reset recipe</button><code class="sn-code">.sn-button--quiet</code></div>
      <div><button type="button" class="sn-button sn-button--destructive" disabled={busy} onclick={() => { saved = 0; actionMessage = 'Sample saves cleared.'; }}>Clear saves</button><code class="sn-code">.sn-button--destructive</code></div>
      <div><button type="button" class="sn-button sn-button--secondary sn-button--icon" aria-label="Add a sample serving" disabled={servings >= maxServings} onclick={() => { servings += 1; actionMessage = `Recipe scaled to ${servings} servings.`; }}><Icon name="plus" size={17} /></button><code class="sn-code">.sn-button--icon</code></div>
      <div><button type="button" class="sn-button" disabled>Publish recipe</button><code class="sn-code">Disabled</code></div>
    </div>
    <p class="sn-feedback" role="status">{actionMessage}</p>
  </div>
</section>

<section class="spec-section" id="fields" tabindex="-1" aria-labelledby="fields-title">
  <header class="spec-heading">
    <p class="sn-eyebrow">Controls</p>
    <h2 class="sn-section-title" id="fields-title">Fields &amp; choices</h2>
    <p>Labels stay visible. Use native controls and describe errors beside the field.</p>
    <code class="sn-code">.sn-field · .sn-label · .sn-control · .sn-choices · .sn-choice · .sn-choice-control · .sn-help--error</code>
  </header>
  <form class="spec-content field-spec" novalidate onsubmit={checkTitle}>
    <div class="sn-field">
      <label class="sn-label" for="demo-title">Recipe title (required)</label>
      <input class="sn-control" id="demo-title" type="text" required maxlength="80" placeholder="e.g. Sheet-pan carrots" bind:this={titleField} bind:value={title} aria-invalid={titleError ? 'true' : undefined} aria-describedby="title-hint" oninput={(event) => { if (event.currentTarget.value.trim()) titleError = false; formMessage = ''; }} />
      <p class={titleError ? 'sn-help sn-help--error' : 'sn-help'} id="title-hint">{titleError ? 'Enter a title before continuing.' : 'Try checking this field while it’s empty.'}</p>
    </div>
    <div class="sn-field">
      <label class="sn-label" for="demo-course">Course</label>
      <select class="sn-control" id="demo-course" bind:value={course}>
        {#each courses as item (item)}<option value={item}>{item}</option>{/each}
      </select>
      <p class="sn-help">Selected: <strong>{course}</strong></p>
    </div>
    <div class="sn-field">
      <label class="sn-label" for="demo-notes">Cook’s notes</label>
      <textarea class="sn-control" id="demo-notes" rows="2" bind:value={notes}></textarea>
    </div>
    <div class="sn-field">
      <label class="sn-label" for="demo-version">Recipe version</label>
      <input class="sn-control" id="demo-version" value="v1.2" disabled />
      <p class="sn-help">Disabled · set by the recipe history.</p>
    </div>
    <fieldset class="sn-field">
      <legend class="sn-label">Cooking method</legend>
      <div class="sn-choices">
        {#each ['Oven', 'Air fryer'] as item (item)}
          <label class="sn-choice"><input class="sn-choice-control" type="radio" name="method" value={item} bind:group={method} /> {item}</label>
        {/each}
      </div>
    </fieldset>
    <fieldset class="sn-field">
      <legend class="sn-label">Prep options</legend>
      <div class="sn-choices">
        <label class="sn-choice"><input class="sn-choice-control" type="checkbox" bind:checked={keepSkin} /> Leave skins on</label>
      </div>
    </fieldset>
    <div class="form-actions">
      <button type="submit" class="sn-button sn-button--secondary">Check title</button>
      <div role="status">{#if formMessage}<p class="sn-feedback sn-feedback--success">{formMessage}</p>{/if}</div>
    </div>
  </form>
  <div class="spec-content control-variants">
    <div class="sn-card app-stack">
      <h3 class="sn-title">Typed servings</h3>
      <Servings label="Sample servings" value={parsedServings ?? base} bind:text={typedServings} max={limits.servings}
        placeholder={String(base)} describedby="typed-servings-hint" invalid={invalidServings} />
      <p class={['sn-help', { 'sn-help--error': invalidServings }]} id="typed-servings-hint">
        {invalidServings ? `Enter a whole number from 1 to ${limits.servings}. Using ${base} servings.` : `Use the buttons or type a whole number from 1 to ${limits.servings}.`}
      </p>
      <code class="sn-code">Servings · bind:text</code>
    </div>
    <div class="sn-card app-stack">
      <h3 class="sn-title">Saved and editable scores</h3>
      <Rating label="Sample rating" bind:value={editableRating} clearable />
      <div class="app-line"><span class="sn-help">Saved example</span><Rating value={4.5} readonly /></div>
      <code class="sn-code">Rating · clearable · readonly</code>
    </div>
  </div>
</section>

<section class="spec-section" id="surfaces" tabindex="-1" aria-labelledby="surfaces-title">
  <header class="spec-heading">
    <p class="sn-eyebrow">Containers</p>
    <h2 class="sn-section-title" id="surfaces-title">Surfaces &amp; signals</h2>
    <p>Group related content once. Use short marks for metadata and full sentences for feedback.</p>
    <code class="sn-code">.sn-card · .sn-badge · .sn-feedback</code>
  </header>
  <div class="spec-content surface-spec">
    <article class="sn-card notebook-sample">
      <code class="sn-code">.sn-card</code>
      <h3 class="sn-title">Make it a meal</h3>
      <p>Serve the potatoes with roast salmon and a spoonful of lemon yogurt.</p>
      <div class="tag-line">
        <span class="sn-badge">Side dish</span><span class="sn-badge sn-badge--citrus">30 min</span><span class="sn-badge sn-badge--success">Tested</span>
      </div>
      <code class="sn-code">.sn-badge · --citrus · --success</code>
      <a href="#recipe">See the recipe card <Icon name="up" size={15} /></a>
    </article>
    <div class="feedback-list">
      <div><p class="sn-feedback"><strong>Cooking tip.</strong> Dry the potatoes well for crisper edges.</p><code class="sn-code">.sn-feedback</code></div>
      <div><p class="sn-feedback sn-feedback--success"><strong>Ready to cook.</strong> Your ingredient amounts are set.</p><code class="sn-code">.sn-feedback--success</code></div>
      <div><p class="sn-feedback sn-feedback--error"><strong>Amount not recognized.</strong> Use a number like 2 or ½.</p><code class="sn-code">.sn-feedback--error</code></div>
    </div>
  </div>
</section>

<style>
  .intro { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: var(--sn-space-3) var(--sn-space-6); margin-bottom: var(--sn-space-6); }
  .kit-kicker, .sample-kicker { display: flex; gap: var(--sn-space-2); align-items: center; color: var(--sn-action); margin-bottom: var(--sn-space-2); }
  .kit-kicker span { width: .64rem; height: .64rem; border: 1px solid var(--sn-control-line); border-radius: 2px; background: var(--sn-citrus); }
  .intro-copy, .sample-description { color: var(--sn-muted); margin-top: var(--sn-space-2); }
  .section-nav { display: flex; flex-wrap: wrap; gap: 0 var(--sn-space-4); }
  .section-nav a { display: inline-flex; align-items: center; min-height: var(--sn-target); color: var(--sn-action); font-size: var(--sn-type-small); font-weight: 740; text-decoration-color: var(--sn-control-line); }
  .section-nav a:hover { text-decoration-color: currentColor; }
  section { scroll-margin-block-start: var(--sn-space-4); }
  .sample-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--sn-space-1) var(--sn-space-3); }
  .sample-kicker { margin-bottom: 0; }
  .sample-name { grid-column: 1 / -1; }
  .ingredient-head { display: flex; flex-wrap: wrap; gap: var(--sn-space-2); justify-content: space-between; align-items: center; margin-bottom: var(--sn-space-3); }
  .serving-tools { display: flex; flex-wrap: wrap; gap: var(--sn-space-2); align-items: center; }
  .tasting-pane { --sn-action: var(--sn-citrus); }
  .tasting { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: var(--sn-space-1) var(--sn-space-2); border-top: 1px solid #a9d8d44d; padding-top: var(--sn-space-3); }
  .rating-value { padding-bottom: var(--sn-space-2); color: var(--sn-citrus); font-size: var(--sn-type-title); font-weight: 740; white-space: nowrap; }
  .rating-value span { color: var(--sn-tray-muted); font-size: var(--sn-type-small); font-weight: 500; }
  .sample-caption { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--sn-space-1) var(--sn-space-3); align-items: baseline; margin-top: var(--sn-space-2); color: var(--sn-muted); font-size: var(--sn-type-small); }

  .spec-section { display: grid; grid-template-columns: minmax(0, 15rem) minmax(0, 1fr); gap: clamp(var(--sn-space-4), 3vw, var(--sn-space-8)); padding-block: var(--sn-space-8); border-top: 1px solid var(--sn-line); }
  .recipe-demo + .spec-section { margin-top: var(--sn-space-8); }
  .spec-heading .sn-eyebrow { color: var(--sn-action); margin-bottom: var(--sn-space-2); }
  .spec-heading > p:not(.sn-eyebrow) { margin-block: var(--sn-space-2) var(--sn-space-3); color: var(--sn-muted); }
  .spec-content { min-width: 0; }
  .palette { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 7.4rem), 1fr)); gap: var(--sn-space-3); }
  .palette > div { display: grid; align-content: start; font-size: var(--sn-type-small); }
  .swatch { height: 2.6rem; margin-bottom: var(--sn-space-1); border: 1px solid var(--sn-control-line); border-radius: var(--sn-radius-field); }
  .foundation-detail { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr)); gap: var(--sn-space-6); margin-top: var(--sn-space-6); }
  .type-spec ul { margin: var(--sn-space-3) 0 0; padding: 0; list-style: none; }
  .type-spec li { display: grid; grid-template-columns: minmax(0, 9rem) minmax(0, 1fr); align-items: baseline; gap: var(--sn-space-2); padding: var(--sn-space-2) 0; border-top: 1px solid var(--sn-line); }
  .type-spec li > span { overflow-wrap: anywhere; }
  .type-display, .type-section, .type-title { font-weight: 740; letter-spacing: -.045em; line-height: 1.08; }
  .type-caption { font-family: var(--sn-mono); letter-spacing: .09em; }
  .space-list { display: grid; margin-block: var(--sn-space-2); }
  .space-list > div { display: grid; grid-template-columns: minmax(0, 8rem) 3rem auto; align-items: center; gap: var(--sn-space-2); min-height: 1.55rem; font-size: var(--sn-type-caption); }
  .space-mark { height: .65rem; background: var(--sn-action); border-radius: 2px; }
  .shape-list { display: flex; flex-wrap: wrap; gap: var(--sn-space-2); }
  .shape-list > * { padding: var(--sn-space-2); border: 1px solid var(--sn-control-line); background: var(--sn-surface); }
  .elevation { box-shadow: var(--sn-elevation); border-radius: var(--sn-radius-card); }
  .focus-sample { display: inline-flex; align-items: center; flex-wrap: wrap; gap: var(--sn-space-2); min-height: var(--sn-target); border-radius: var(--sn-radius-field); font-size: var(--sn-type-small); }
  .button-line { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: start; gap: var(--sn-space-4); margin-bottom: var(--sn-space-4); }
  .button-line > div, .feedback-list > div { display: grid; justify-items: start; gap: var(--sn-space-1); }
  .feedback-list .sn-feedback { width: 100%; }
  .field-spec, .surface-spec, .control-variants { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: var(--sn-space-4); }
  .control-variants { grid-column: 2; }
  .control-variants > .sn-card { align-content: start; }
  .form-actions { grid-column: 1 / -1; display: flex; align-items: center; flex-wrap: wrap; gap: var(--sn-space-2) var(--sn-space-4); }
  .notebook-sample, .feedback-list { display: grid; align-content: start; gap: var(--sn-space-3); }
  .tag-line { display: flex; flex-wrap: wrap; gap: var(--sn-space-2); }
  .notebook-sample a { display: inline-flex; align-items: center; gap: var(--sn-space-1); justify-self: start; min-height: var(--sn-target); font-size: var(--sn-type-small); color: var(--sn-action); font-weight: 700; }
  @media (max-width: 47rem) {
    .spec-section { grid-template-columns: minmax(0, 1fr); }
    .control-variants { grid-column: 1; }
    .button-line { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .intro { margin-bottom: var(--sn-space-3); }
  }
</style>
