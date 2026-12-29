<script lang="ts">
  let { value = $bindable(0), label = 'Tasting score', readonly = false, clearable = false, fieldId,
    describedby, invalid = false }: {
    value?: number; label?: string; readonly?: boolean; clearable?: boolean; fieldId?: string;
    describedby?: string; invalid?: boolean;
  } = $props();
  const id = $props.id();
  const stars = [1, 2, 3, 4, 5];
  const path = 'M12 2.4l2.9 5.9 6.5 1-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-1Z';
</script>

{#snippet starShape(star: number)}
  {const half = $derived(`${id}-fill-${star}`)}
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none">
    <defs><clipPath id={half}><rect width="12" height="24" /></clipPath></defs>
    {#if value >= star - .5}
      <path d={path} fill="currentColor" clip-path={value < star ? `url(#${half})` : undefined} />
    {/if}
    <path d={path} stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" />
  </svg>
{/snippet}

{#if readonly}
  <span class="sn-rating-display" role="img" aria-label={`${value} out of 5 stars`}>
    {#each stars as star (star)}{@render starShape(star)}{/each}
  </span>
{:else}
  <fieldset class="sn-rating" id={fieldId} tabindex="-1" aria-describedby={describedby}>
    <legend class="sn-label">{label}</legend>
    <div class="sn-rating-scale">
      {#each stars as star (star)}
        <div class="sn-rating-star">
          {#each [star - .5, star] as score (score)}
            {const option = $derived(`${id}-${score}`)}
            <input type="radio" id={option} class="sn-visually-hidden" name={id} value={score} bind:group={value}
              aria-describedby={describedby} />
            <label for={option}><span class="sn-visually-hidden">{score} {score === 1 ? 'star' : 'stars'}</span></label>
          {/each}
          {@render starShape(star)}
        </div>
      {/each}
    </div>
    {#if clearable}
      <div class="sn-rating-tools">
        <button type="button" class="sn-button sn-button--secondary" aria-disabled={value === 0 && !invalid}
          onclick={() => { if (value !== 0 || invalid) value = 0; }}>Clear rating</button>
        <span class="sn-help sn-measure" aria-live="polite">{value ? `${value} / 5` : 'Not rated'}</span>
      </div>
    {/if}
  </fieldset>
{/if}
