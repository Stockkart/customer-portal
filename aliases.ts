import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const shared = (...segments: string[]) => path.resolve(root, 'src/shared', ...segments);

/**
 * Import names kept from the inventory-platform monorepo, so copied files stay byte-for-byte
 * comparable with their source. Keep in sync with `paths` in tsconfig.json.
 * Order matters: the longer `ui-kit/theme/tokens.css` entry must come before `ui-kit`.
 */
export const workspaceAliases: Record<string, string> = {
  '@inventory-platform/ui-kit/theme/tokens.css': shared('ui-kit/theme/tokens.css'),
  '@inventory-platform/ui-kit': shared('ui-kit/index.ts'),
  '@inventory-platform/contracts': shared('contracts/index.ts'),
  '@inventory-platform/query': shared('query/index.ts'),
  '@inventory-platform/shell': shared('shell/index.ts'),
};
