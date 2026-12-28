<script lang="ts">
	import '../app.css';
	import { maxNameLength, maxNoteLength, newToolSchema } from '#lib/tool.ts';
	import { browser } from '$app/env';
	import ToolCard from './ToolCard.svelte';
	import { addTool, getTools } from './tools.remote.ts';

	const { name, note } = addTool.fields;

	function focusField(selector: string) {
		addTool.element?.querySelector<HTMLElement>(selector)?.focus();
	}

	// Disabling the submit button drops the focus, so each submission ends on the field to fill in next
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
			<div class="field">
				<label for="name">Name (required)</label>
				<input
					{...name.as('text')}
					id="name"
					required
					maxlength={maxNameLength}
					autocomplete="off"
					aria-describedby="name-issues"
				>
				<div id="name-issues" class="error" aria-live="polite">
					{#each name.issues() as issue (issue.message)}
						<p>{issue.message}</p>
					{/each}
				</div>
			</div>
			<div class="field">
				<label for="note">Note</label>
				<!-- Svelte does not server-render a textarea value that comes from a spread, so without JavaScript the text would be lost -->
				<textarea
					{...note.as('text')}
					value={note.value()}
					id="note"
					maxlength={maxNoteLength}
					aria-describedby="note-issues"
				></textarea>
				<div id="note-issues" class="error" aria-live="polite">
					{#each note.issues() as issue (issue.message)}
						<p>{issue.message}</p>
					{/each}
				</div>
			</div>
			<button type="submit" disabled={addTool.pending > 0}>Add tool</button>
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
				<button type="button" onclick={() => retry(reset)}>Try again</button>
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
		gap: 1.25rem;
		max-inline-size: 32rem;
	}

	.field {
		display: grid;
		gap: 0.25rem;
	}

	input,
	textarea {
		inline-size: 100%;
	}

	textarea {
		field-sizing: content;
		min-block-size: 4lh;
	}

	input[aria-invalid="true"],
	textarea[aria-invalid="true"] {
		border: 2px solid var(--error);
	}

	button[type="submit"] {
		justify-self: start;
		font-weight: 600;
		color: var(--on-accent);
		background: var(--accent);
		border-color: var(--accent);
	}

	button[type="submit"]:disabled {
		cursor: progress;
		opacity: 0.6;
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
