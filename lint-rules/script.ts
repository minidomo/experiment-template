// The Biome plugin with the custom rules for the scripts of Svelte files. A Biome plugin cannot read the markup,
// so the rules for the markup are in markup.ts. Biome runs every rule that this file exports.
export { preferWritableDerived } from './script/prefer-writable-derived.ts';
