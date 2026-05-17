import * as fs from 'node:fs/promises';
import * as path from 'node:path';

/**
 * Resolve the on-disk root that contains the template files
 * (`skills/`, `agents/`, `phases/`, `hooks/`, `mcp/`).
 *
 * Search order:
 *   1. `VIPER_TEMPLATES_DIR` env var (explicit override).
 *   2. `<this-module>/files/`        — workspace source layout.
 *   3. `<this-module>/../files/`     — compiled lib (built dist alongside source files).
 *   4. `<this-module>/../templates/` — published-package layout (dist/publish/dist + dist/publish/templates).
 */
let cachedRoot: string | undefined;

export async function resolveTemplateRoot(): Promise<string> {
  if (cachedRoot) return cachedRoot;

  const fromEnv = process.env.VIPER_TEMPLATES_DIR;
  if (fromEnv) {
    cachedRoot = path.resolve(fromEnv);
    return cachedRoot;
  }

  const selfDir = __dirname;
  const candidates = [
    path.join(selfDir, 'files'), // workspace dev (loader runs from src/)
    path.join(selfDir, '..', 'src', 'files'), // workspace dev compiled (loader from dist/)
    path.join(selfDir, '..', 'files'), // compiled lib with copied assets
    path.join(selfDir, '..', 'templates'), // published bundle (dist + sibling templates/)
    path.join(selfDir, '..', '..', 'templates'),
  ];

  for (const candidate of candidates) {
    try {
      const stat = await fs.stat(candidate);
      if (stat.isDirectory()) {
        cachedRoot = candidate;
        return cachedRoot;
      }
    } catch {
      continue;
    }
  }

  throw new Error(
    `Could not locate viper templates directory. Set VIPER_TEMPLATES_DIR or check the install.`,
  );
}

/** Read a template file relative to the template root. */
export async function readTemplate(relPath: string): Promise<string> {
  const root = await resolveTemplateRoot();
  return fs.readFile(path.join(root, relPath), 'utf8');
}

/**
 * Substitute `{{key}}` placeholders. Unknown keys are left untouched (callers
 * that need stricter behavior can lint the output themselves).
 */
export function applyPlaceholders(
  content: string,
  values: Record<string, string>,
): string {
  return content.replace(/\{\{(\w+)\}\}/g, (whole, key) =>
    values[key] !== undefined ? values[key] : whole,
  );
}

export async function loadTemplate(
  relPath: string,
  values: Record<string, string> = {},
): Promise<string> {
  const raw = await readTemplate(relPath);
  return applyPlaceholders(raw, values);
}
