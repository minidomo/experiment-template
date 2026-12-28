// Deletes the build output of the package in the current directory, because tsc keeps the output of deleted sources.
import { rmSync } from 'node:fs';

for (const path of ['dist', 'tsconfig.tsbuildinfo']) rmSync(path, { recursive: true, force: true });
