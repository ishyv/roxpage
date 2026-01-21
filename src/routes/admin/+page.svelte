<script lang="ts">
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';

  onMount(() => {
    goto('/admin/schedule');
  });
</script>

<p>Redirecting to schedule...</p>
