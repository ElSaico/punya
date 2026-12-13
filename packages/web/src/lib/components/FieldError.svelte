<!-- What is wrong with the field above it; empty, but still in place, while the field is valid. -->
<script lang="ts">
	interface Props {
		id: string;
		message: string | undefined;
	}

	let { id, message }: Props = $props();
</script>

<p {id} class="error">{message ?? ''}</p>

<style>
	.error {
		margin: 0.25rem 0 0;
		min-height: 1lh;
		font-size: var(--text-small);
		color: var(--color-text-strong);
	}
</style>
