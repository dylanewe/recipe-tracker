<script lang="ts">
  import { page } from '$app/state';
  import Icon from '#lib/components/Icon.svelte';
</script>

<svelte:head><title>{page.status} · Supper Notes</title></svelte:head>
<section class="sn-card app-stack" aria-labelledby="error-heading">
  <div class="app-page-head">
    <p class="sn-eyebrow">{page.status} · Supper Notes</p>
    <h1 class="sn-section-title" id="error-heading">{page.status === 404 ? 'A missing page' : 'The recipe box didn’t open'}</h1>
    <p class="sn-feedback sn-feedback--error">{page.status === 500 ? 'Check that MongoDB is running and the notebook environment variables are set, then try again.' : page.error?.message}</p>
  </div>
  <div><a class="sn-button" href="/"><Icon name="left" size={17} /> Back to the recipe box</a></div>
</section>

<style>
  .app-page-head { margin-bottom: 0; }
</style>
