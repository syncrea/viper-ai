import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { detectSpecTools } from './spec-tools';

async function mkTmp(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), 'viper-spec-'));
}

describe('detectSpecTools', () => {
  it('detects openspec dir', async () => {
    const tmp = await mkTmp();
    await fs.mkdir(path.join(tmp, 'openspec'));
    const result = await detectSpecTools(tmp);
    expect(result.openspec).toBeDefined();
    expect(result.speckit).toBeUndefined();
  });

  it('detects speckit config file', async () => {
    const tmp = await mkTmp();
    await fs.writeFile(path.join(tmp, 'speckit.config.json'), '{}');
    const result = await detectSpecTools(tmp);
    expect(result.speckit).toMatch(/speckit\.config\.json$/);
  });

  it('detects gsd dir', async () => {
    const tmp = await mkTmp();
    await fs.mkdir(path.join(tmp, 'gsd'));
    const result = await detectSpecTools(tmp);
    expect(result.gsd).toBeDefined();
  });

  it('returns empty for non-spec projects', async () => {
    const tmp = await mkTmp();
    expect(await detectSpecTools(tmp)).toEqual({});
  });
});
