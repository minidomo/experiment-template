import * as v from 'valibot';

export const verdicts = ['trying', 'keep', 'drop'] as const;
export type Verdict = (typeof verdicts)[number];

export interface Tool {
  id: string;
  name: string;
  note: string;
  verdict: Verdict;
}

export const maxNameLength = 60;
export const maxNoteLength = 280;

export const newToolSchema = v.object({
  name: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty('Enter the name of the tool.'),
    v.maxLength(maxNameLength, `Use at most ${maxNameLength} characters.`),
  ),
  note: v.pipe(v.string(), v.trim(), v.maxLength(maxNoteLength, `Use at most ${maxNoteLength} characters.`)),
});
export type NewTool = v.InferOutput<typeof newToolSchema>;

export const verdictChangeSchema = v.object({ id: v.string(), verdict: v.picklist(verdicts) });
export type VerdictChange = v.InferOutput<typeof verdictChangeSchema>;
