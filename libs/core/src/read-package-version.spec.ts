import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { readPackageVersion } from './read-package-version';

async function writePkg(
  dir: string,
  name: string,
  version: string,
): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(
    path.join(dir, 'package.json'),
    JSON.stringify({ name, version }, null, 2),
  );
}

describe('readPackageVersion', () => {
  it('returns the nearest matching package.json version', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'viper-pkg-ver-'));
    await writePkg(root, '@viper-ai/source', '9.9.9');
    const appDir = path.join(root, 'apps', 'viper-cli', 'dist');
    await writePkg(path.dirname(appDir), '@viper-ai/viper-cli', '1.2.3');
    await fs.mkdir(appDir, { recursive: true });

    expect(
      readPackageVersion(appDir, ['@viper-ai/viper-cli', '@viper-ai/cli']),
    ).toBe('1.2.3');
  });

  it('falls back to the publish package name', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'viper-pkg-ver-'));
    const binDir = path.join(root, 'dist', 'publish', 'dist');
    await writePkg(path.dirname(binDir), '@viper-ai/cli', '2.0.0');
    await fs.mkdir(binDir, { recursive: true });

    expect(
      readPackageVersion(binDir, ['@viper-ai/viper-cli', '@viper-ai/cli']),
    ).toBe('2.0.0');
  });

  it('returns 0.0.0 when no matching package.json is found', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'viper-pkg-ver-'));
    expect(readPackageVersion(root, ['@viper-ai/viper-cli'])).toBe('0.0.0');
  });
});
