import { detectSpecTools } from '@viper-ai/core';
import { jsonContent, type ToolRegistration } from './types';

export const registerDetectSpecTools: ToolRegistration = (server) => {
  server.registerTool(
    'viper_detect_spec_tools',
    {
      description:
        'Detect OpenSpec / SpecKit / GSD presence in the current project. Used by the viper-3-plan skill to offer a handoff.',
      inputSchema: {},
    },
    async () => {
      const result = await detectSpecTools(process.cwd());
      return jsonContent(result);
    },
  );
};
