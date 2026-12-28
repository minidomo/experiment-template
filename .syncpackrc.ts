import type { RcFile } from 'syncpack';

export default {
  versionGroups: [
    {
      label: 'Internal packages use the workspace:* protocol',
      dependencies: ['@minidomo/*'],
      dependencyTypes: ['!local'],
      pinVersion: 'workspace:*',
    },
    {
      // scripts/lint-catalogs.ts checks which catalog each dependency belongs to
      label: 'All the other dependencies must use a pnpm catalog',
      dependencyTypes: ['prod', 'dev', 'peer'],
      policy: 'catalog',
    },
  ],
} satisfies RcFile;
