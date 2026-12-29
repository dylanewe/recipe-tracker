<script lang="ts">
  import Icon from './Icon.svelte';
  let { kind, index, length, move, remove }: {
    kind: string; index: number; length: number; move: (direction: -1 | 1) => void; remove: () => void;
  } = $props();
</script>
<div class="row-controls">
  <button type="button" class="sn-button sn-button--secondary sn-button--icon" aria-label={`Move ${kind} ${index + 1} up`} title="Move up" disabled={index === 0} onclick={() => move(-1)}><Icon name="up" size={17} /></button>
  <button type="button" class="sn-button sn-button--secondary sn-button--icon" aria-label={`Move ${kind} ${index + 1} down`} title="Move down" disabled={index === length - 1} onclick={() => move(1)}><Icon name="down" size={17} /></button>
  <button type="button" class="sn-button sn-button--secondary sn-button--icon remove" aria-label={`Remove ${kind} ${index + 1}`} title="Remove" onclick={remove}><Icon name="close" size={17} /></button>
</div>

<style>
  .row-controls { display: flex; flex-wrap: wrap; gap: var(--sn-space-1); }
  .remove:hover:not(:disabled) { color: var(--sn-danger); background: var(--sn-danger-soft); }
</style>
