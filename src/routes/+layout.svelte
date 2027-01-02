<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import '@fontsource-variable/dm-sans';
  import '@fontsource/oleo-script/latin-400.css';
  import '#lib/app.css';
  import '#lib/design-system/supper.css';
  import Icon from '#lib/components/Icon.svelte';

  let { children } = $props();
  let dark = $state(false);
  let kit = $derived(page.route.id === '/ui-kit');

  onMount(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    function sync() { dark = (document.documentElement.dataset.theme ?? (media.matches ? 'dark' : 'light')) === 'dark'; }
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  });

  function toggleTheme() {
    dark = !dark;
    const preference = dark ? 'dark' : 'light';
    document.documentElement.dataset.theme = preference;
    try { localStorage.setItem('supper-notes-theme', preference); } catch { /* still usable for this page */ }
  }
</script>

<div class="sn-system site-frame" data-sveltekit-preload-data={kit ? 'off' : undefined}>
  <a class="skip" href="#content">Skip to content</a>
  <header class="sn-tray site-header">
    <div class="site-header-inner">
      <a class="site-brand" href="/" aria-label="Mise recipe box">
        <span class="site-mark" aria-hidden="true"></span>
        <span class="sn-wordmark">Mise</span>
      </a>
      <button type="button" class="sn-button sn-button--quiet site-theme" aria-pressed={dark} onclick={toggleTheme}>
        <Icon name="moon" size={19} /><span>Dark mode</span>
      </button>
    </div>
  </header>
  <main class="site-main" id="content" tabindex="-1">
    {@render children()}
  </main>
  <footer class="site-footer">
    <span><span class="sn-wordmark">Mise</span>{#if kit} <span class="sn-eyebrow">/ UI kit</span>{/if}</span>
    <a href={kit ? '/' : '/ui-kit'}>{kit ? 'Recipe box' : 'UI kit'}</a>
  </footer>
</div>

<style>
  .site-frame { display: flex; flex-direction: column; min-height: 100vh; background: var(--sn-page); }
  .skip { position: fixed; z-index: 3; inset: var(--sn-space-2) auto auto var(--sn-space-2); background: var(--sn-surface); padding: var(--sn-space-3); border-radius: var(--sn-radius-field); }
  .skip:not(:focus) { clip-path: inset(50%); }
  .site-header-inner, .site-main, .site-footer { width: min(100% - 2rem, 70rem); margin-inline: auto; }
  .site-header-inner, .site-footer { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sn-space-2) var(--sn-space-4); }
  .site-header-inner { min-height: 3.65rem; }
  .site-brand { display: inline-flex; align-items: center; gap: var(--sn-space-2); min-height: var(--sn-target); text-decoration: none; }
  .site-mark { width: 2.125rem; height: 2.125rem; background: var(--sn-citrus); mask: url('/mise.svg') center / contain no-repeat; }
  .site-footer .sn-wordmark { font-size: 1.375rem; }
  .site-header .site-theme { color: inherit; padding-inline: var(--sn-space-2); background: transparent; }
  .site-header .site-theme:hover, .site-header .site-theme[aria-pressed='true'] { background: #ffffff1f; }
  .site-main { flex: 1; padding-block: clamp(var(--sn-space-6), 4vw, var(--sn-space-12)); }
  .site-footer { border-top: 1px solid var(--sn-line); padding-block: var(--sn-space-3) var(--sn-space-6); color: var(--sn-muted); font-size: var(--sn-type-small); }
  .site-footer a { display: inline-flex; justify-content: flex-end; align-items: center; min-width: var(--sn-target); min-height: var(--sn-target); }
</style>
