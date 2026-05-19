import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { VIPER_MCP_VERSION } from './version';
import { registerAdvancePhase } from './tools/advance-phase';
import { registerCreateIdea } from './tools/create-idea';
import { registerDetectSpecTools } from './tools/detect-spec-tools';
import { registerEnsurePhase } from './tools/ensure-phase';
import { registerGetPhase } from './tools/get-phase';
import { registerListIdeas } from './tools/list-ideas';
import { registerMergeExecution } from './tools/merge-execution';
import { registerPing } from './tools/ping';
import { registerRecordEvent } from './tools/record-event';
import { registerSearchTasks } from './tools/search-tasks';
import { registerSetStatus } from './tools/set-status';
import { registerValidate } from './tools/validate';

export function createServer(): McpServer {
  const server = new McpServer({
    name: 'viper',
    version: VIPER_MCP_VERSION,
  });
  registerPing(server);
  registerValidate(server);
  registerListIdeas(server);
  registerGetPhase(server);
  registerCreateIdea(server);
  registerSetStatus(server);
  registerAdvancePhase(server);
  registerEnsurePhase(server);
  registerSearchTasks(server);
  registerRecordEvent(server);
  registerMergeExecution(server);
  registerDetectSpecTools(server);
  return server;
}
