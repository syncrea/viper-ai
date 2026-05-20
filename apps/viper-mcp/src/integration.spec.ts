import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { execSync } from 'node:child_process';
import * as path from 'node:path';

const repoRoot = path.resolve(__dirname, '../../..');
const mcpMain = path.join(repoRoot, 'apps/viper-mcp/dist/main.js');

describe('viper-mcp stdio integration', () => {
  beforeAll(() => {
    execSync('npx nx build @viper-ai/viper-mcp', {
      cwd: repoRoot,
      stdio: 'inherit',
    });
    execSync(`node ${path.join(repoRoot, 'tools/package-app.mjs')} mcp`, {
      cwd: repoRoot,
      stdio: 'inherit',
    });
  }, 120_000);

  it('initializes and lists VIPER tools', async () => {
    const transport = new StdioClientTransport({
      command: 'node',
      args: [mcpMain],
      cwd: repoRoot,
    });
    const client = new Client(
      { name: 'viper-mcp-integration-test', version: '0.0.0' },
      { capabilities: {} },
    );

    await client.connect(transport);
    const { tools } = await client.listTools();
    expect(tools.length).toBeGreaterThan(0);
    expect(tools.some((t) => t.name.startsWith('viper_'))).toBe(true);
    await client.close();
  }, 30_000);
});
