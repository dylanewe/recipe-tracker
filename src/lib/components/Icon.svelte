<script lang="ts">
  let { name, size = 20 }: { name: string; size?: number } = $props();
</script>

<svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
  {#if name === 'book'}<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4M3 12h4M3 17h4m4-9h5m-5 4h4m-4 4h5"/>
  {:else if name === 'plus'}<path d="M12 5v14M5 12h14"/>
  {:else if name === 'minus'}<path d="M5 12h14"/>
  {:else if name === 'sun'}<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/>
  {:else if name === 'moon'}<path d="M20.5 15A9 9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z"/>
  {:else if name === 'left'}<path d="m10 5-7 7 7 7M3 12h18"/>
  {:else if name === 'right'}<path d="m14 5 7 7-7 7M3 12h18"/>
  {:else if name === 'up'}<path d="m6 11 6-6 6 6m-6-6v14"/>
  {:else if name === 'down'}<path d="m6 13 6 6 6-6m-6 6V5"/>
  {:else if name === 'close'}<path d="m6 6 12 12M18 6 6 18"/>
  {:else if name === 'pin'}<path d="M12 17v5M7 3h10m-9 0v8l-3 3v2h14v-2l-3-3V3"/>
  {:else if name === 'pen'}<path d="m14 5 5 5m-15 10 4-1L21 6a2 2 0 0 0-3-3L5 16l-1 4Z"/>
  {:else if name === 'bowl'}<path d="M3 11h18a9 9 0 0 1-18 0Zm5 9h8M8 7c0-1 2-2 2-4m3 4c0-1 2-2 2-4"/>
  {:else if name === 'layers'}<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>
  {/if}
</svg>
