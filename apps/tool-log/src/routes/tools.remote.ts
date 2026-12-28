import { error, invalid } from '@sveltejs/kit';
import { insertTool, listTools, updateVerdict } from '#lib/server/tools.ts';
import { newToolSchema, verdictChangeSchema } from '#lib/tool.ts';
import { command, form, query } from '$app/server';

export const getTools = query(() => listTools());

export const addTool = form(newToolSchema, (tool, issue) => {
  if (!insertTool(tool)) invalid(issue.name(`${tool.name} is already in the log.`));
  void getTools().refresh();
  return { added: tool.name };
});

export const setVerdict = command(verdictChangeSchema, (change) => {
  if (!updateVerdict(change)) error(404, 'This tool is no longer in the log.');
  void getTools().refresh();
});
