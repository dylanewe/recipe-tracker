<script lang="ts">
  import Icon from '#lib/components/Icon.svelte';

  let { value = $bindable(4), text = $bindable(), min = 1, max = 12, label = 'Servings',
    inputLabel = label, placeholder, describedby, invalid = false }: {
    value?: number;
    text?: string;
    min?: number;
    max?: number;
    label?: string;
    inputLabel?: string;
    placeholder?: string;
    describedby?: string;
    invalid?: boolean;
  } = $props();

  function change(by: number) {
    const next = Math.min(max, Math.max(min, value + by));
    if (text === undefined) value = next;
    else text = String(next);
  }
</script>

<div class="sn-stepper" role="group" aria-label={label}>
  <button type="button" class="sn-button sn-button--secondary sn-button--icon" aria-label={`Decrease ${label.toLowerCase()}`} disabled={value <= min} onclick={() => change(-1)}>
    <Icon name="minus" size={17} />
  </button>
  {#if text === undefined}
    <output class="sn-measure" aria-label={label} aria-live="polite" aria-atomic="true">{value}</output>
  {:else}
    <input class="sn-control sn-stepper-input sn-measure" aria-label={inputLabel} aria-describedby={describedby}
      aria-invalid={invalid} inputmode="numeric" {placeholder} bind:value={text} />
  {/if}
  <button type="button" class="sn-button sn-button--secondary sn-button--icon" aria-label={`Increase ${label.toLowerCase()}`} disabled={value >= max} onclick={() => change(1)}>
    <Icon name="plus" size={17} />
  </button>
</div>
