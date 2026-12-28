<script lang="ts">
	import { isHttpError } from '@sveltejs/kit';
	import { Field, FieldLabel } from '@ui-sdk/svelte/field';
	import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from '@ui-sdk/svelte/segmented-control';
	import { type Tool, type Verdict, verdicts } from '#lib/tool.ts';
	import { getTools, setVerdict } from './tools.remote.ts';

	const { tool }: { tool: Tool } = $props();

	let failure = $state('');
	let lastSave = Promise.resolve();

	function choose(verdict: Verdict) {
		const { id } = tool;
		const optimistic = getTools().withOverride((tools) =>
			tools.map((other) => (other.id === id ? { ...other, verdict } : other)),
		);
		// Requests that overlap can reach the server out of order, so each one waits for the previous one
		lastSave = lastSave.then(async () => {
			failure = '';
			try {
				await setVerdict({ id, verdict }).updates(optimistic);
			} catch (cause) {
				const reason = isHttpError(cause) ? cause.body.message : 'Check your connection, then try again.';
				failure = `The verdict did not change. ${reason}`;
			}
		});
	}
</script>

<article>
	<h3>{tool.name}</h3>
	{#if tool.note}
		<p class="note">{tool.note}</p>
	{/if}
	<div class="verdict">
		<Field>
			<FieldLabel>Verdict on {tool.name}</FieldLabel>
			<SegmentedControl bind:value={() => tool.verdict, choose}>
				<SegmentedControlIndicator />
				{#each verdicts as option (option)}
					<SegmentedControlItem value={option}>{option}</SegmentedControlItem>
				{/each}
			</SegmentedControl>
		</Field>
	</div>
	<p class="error" role="alert">{failure}</p>
</article>

<style>
	article {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		block-size: 100%;
		box-sizing: border-box;
		padding: 1rem;
		background: var(--surface);
		border: 1px solid var(--divider);
		border-radius: 0.5rem;
	}

	h3,
	.note,
	.verdict {
		overflow-wrap: anywhere;
	}

	.note,
	.verdict :global([data-slot="field-label"]) {
		color: var(--text-muted);
	}

	.verdict {
		margin-block-start: auto;
	}

	.verdict :global([data-slot="field-label"]) {
		font-size: 0.875rem;
	}
</style>
