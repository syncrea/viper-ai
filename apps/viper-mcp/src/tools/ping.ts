import { VIPER_MCP_VERSION } from '../version';
import { jsonContent, type ToolRegistration } from './types';

export const registerPing: ToolRegistration = (server) => {
  server.registerTool(
    'viper_ping',
    {
      description:
        'Capability probe — confirms the viper MCP server is reachable. Returns server version and cwd.',
      inputSchema: {},
    },
    () =>
      jsonContent({
        ok: true,
        version: VIPER_MCP_VERSION,
        cwd: process.cwd(),
      }),
  );
};
