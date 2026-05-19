import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

interface PackageJson {
  name?: string;
  version?: string;
}

/**
 * Walk upward from `startDir` and return the version from the nearest
 * package.json whose `name` is listed in `packageNames`.
 */
export function readPackageVersion(
  startDir: string,
  packageNames: readonly string[],
): string {
  const wanted = new Set(packageNames);
  let dir = startDir;

  for (let depth = 0; depth < 8; depth++) {
    try {
      const raw = readFileSync(join(dir, 'package.json'), 'utf8');
      const pkg = JSON.parse(raw) as PackageJson;
      if (pkg.name && pkg.version && wanted.has(pkg.name)) {
        return pkg.version;
      }
    } catch {
      // missing or unreadable package.json — keep walking
    }

    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  return '0.0.0';
}
