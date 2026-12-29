<script lang="ts">
  let { id, message }: { id: string; message?: string } = $props();
</script>
{#if message}<p class="sn-help sn-help--error" id={`${id}-issue`}>{message}</p>{/if}
