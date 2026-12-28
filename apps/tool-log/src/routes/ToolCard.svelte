<script lang="ts">
	import { isHttpError } from '@sveltejs/kit';
	import { type Tool, type Verdict, verdicts } from '#lib/tool.ts';
	import { setVerdict } from './tools.remote.ts';

	const { tool }: { tool: Tool } = $props();

	let failure = $state('');

	async function choose(verdict: Verdict) {
		failure = '';
		try {
			await setVerdict({ id: tool.id, verdict });
		} catch (cause) {
			const reason = isHttpError(cause) ? cause.body.message : 'Check your connection, then try again.';
			failure = `The verdict did not change. ${reason}`;
		}
	}
</script>

<article>
	<h3>{tool.name}</h3>
	{#if tool.note}
		<p class="note">{tool.note}</p>
	{/if}
	<fieldset>
		<legend>Verdict on {tool.name}</legend>
		{#each verdicts as verdict (verdict)}
			<button type="button" aria-pressed={tool.verdict === verdict} onclick={() => choose(verdict)}>{verdict}</button>
		{/each}
	</fieldset>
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
	.note {
		overflow-wrap: anywhere;
	}

	.note,
	legend {
		color: var(--text-muted);
	}

	fieldset {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		min-inline-size: 0;
		margin: 0;
		margin-block-start: auto;
		padding: 0;
		border: 0;
	}

	legend {
		padding: 0;
		font-size: 0.875rem;
	}

	button::first-letter {
		text-transform: uppercase;
	}

	button[aria-pressed="true"] {
		font-weight: 600;
		color: var(--on-accent);
		background: var(--accent);
		border-color: var(--accent);
	}

	@media (forced-colors: active) {
		button[aria-pressed="true"] {
			color: HighlightText;
			background: Highlight;
		}
	}
</style>
