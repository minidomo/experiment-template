<script lang="ts">
	import '../app.css';
	import { Button } from '@ui-sdk/svelte/button';
	import { Field, FieldError, FieldLabel } from '@ui-sdk/svelte/field';
	import { Input } from '@ui-sdk/svelte/input';
	import { Textarea } from '@ui-sdk/svelte/textarea';
	import { maxNameLength, maxNoteLength, newToolSchema } from '#lib/tool.ts';
	import { browser } from '$app/env';
	import ToolCard from './ToolCard.svelte';
	import { addTool, getTools } from './tools.remote.ts';

	const { name, note } = addTool.fields;

	function focusField(selector: string) {
		addTool.element?.querySelector<HTMLElement>(selector)?.focus();
	}

	$effect(() => {
		if (addTool.fields.allIssues()) focusField('[aria-invalid="true"]');
	});
	$effect(() => {
		if (addTool.result) focusField('input');
	});

	function retry(reset: () => void) {
		// The query keeps its error until a refresh, so a reset alone fails again without a request
		void getTools().refresh();
		reset();
	}
</script>

<svelte:head>
	<title>Tool log</title>
	<meta name="description" content="A log of the tools under trial and the verdict on each one.">
</svelte:head>

<main>
	<header>
		<h1>Tool log</h1>
		<p>The tools under trial and the verdict on each one.</p>
	</header>

	<section>
		<h2 id="add-heading">Add a tool</h2>
		<form {...addTool.preflight(newToolSchema)} aria-labelledby="add-heading">
			<Field {...name.issues() && { invalid: true }}>
				<FieldLabel>Name (required)</FieldLabel>
				<Input {...name.as('text')} required maxlength={maxNameLength} autocomplete="off" />
				<FieldError>
					{#snippet children(state)}
						{name.issues()?.[0]?.message ?? state.message}
					{/snippet}
				</FieldError>
			</Field>
			<Field {...note.issues() && { invalid: true }}>
				<FieldLabel>Note</FieldLabel>
				<Textarea {...note.as('text')} maxlength={maxNoteLength} />
				<FieldError>
					{#snippet children(state)}
						{note.issues()?.[0]?.message ?? state.message}
					{/snippet}
				</FieldError>
			</Field>
			<Button type="submit" disabled={addTool.pending > 0} focusableWhenDisabled>Add tool</Button>
			<p role="status">{addTool.result ? `Added ${addTool.result.added}.` : ''}</p>
		</form>
	</section>

	<section>
		<h2>Tools</h2>
		<!-- With a pending snippet, the server renders that snippet instead of the tools -->
		<svelte:boundary pending={browser ? loading : undefined}>
			<ul>
				{#each await getTools() as tool (tool.id)}
					<li><ToolCard {tool} /></li>
				{/each}
			</ul>

			{#snippet failed(_error, reset)}
				<p class="error" role="alert">The tools did not load.</p>
				<Button onclick={() => retry(reset)}>Try again</Button>
			{/snippet}
		</svelte:boundary>
	</section>
</main>

{#snippet loading()}
	<p>Loading the tools…</p>
{/snippet}

<style>
	main {
		display: grid;
		gap: 2rem;
		max-inline-size: 64rem;
		margin-inline: auto;
		padding: 1.5rem 1rem 3rem;
	}

	section {
		display: grid;
		gap: 1rem;
	}

	form {
		display: grid;
		gap: 0.25rem;
		max-inline-size: 32rem;
	}

	/* The last row keeps space for the error, so the form does not move when one appears */
	form :global([data-slot="field"]) {
		grid-template-rows: auto auto minmax(1lh, auto);
	}

	[role="status"] {
		min-block-size: 1lh;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
		gap: 1rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
</style>
