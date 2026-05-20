export type SkillId =
  | 'viper'
  | 'viper-1-vision'
  | 'viper-2-investigate'
  | 'viper-3-plan'
  | 'viper-4-execute'
  | 'viper-5-review';

export type AgentId = 'viper-ideator' | 'viper-investigator' | 'viper-executor';

export type PhaseTemplateId =
  | 'vision'
  | 'investigation'
  | 'plan'
  | 'execution'
  | 'review';

export interface TemplateCatalog {
  skills: Record<SkillId, string>;
  agents: Record<AgentId, string>;
  phases: Record<PhaseTemplateId, string>;
  hooks: { settings: string };
  mcp: { config: string };
}

export const TEMPLATES: TemplateCatalog = {
  skills: {
    viper: 'skills/viper/SKILL.md',
    'viper-1-vision': 'skills/viper-1-vision/SKILL.md',
    'viper-2-investigate': 'skills/viper-2-investigate/SKILL.md',
    'viper-3-plan': 'skills/viper-3-plan/SKILL.md',
    'viper-4-execute': 'skills/viper-4-execute/SKILL.md',
    'viper-5-review': 'skills/viper-5-review/SKILL.md',
  },
  agents: {
    'viper-ideator': 'agents/viper-ideator.md',
    'viper-investigator': 'agents/viper-investigator.md',
    'viper-executor': 'agents/viper-executor.md',
  },
  phases: {
    vision: 'phases/vision.md',
    investigation: 'phases/investigation.md',
    plan: 'phases/plan.md',
    execution: 'phases/execution.md',
    review: 'phases/review.md',
  },
  hooks: { settings: 'hooks/settings.local.json' },
  mcp: { config: 'mcp/mcp.json' },
};

export const SKILL_IDS: SkillId[] = Object.keys(TEMPLATES.skills) as SkillId[];
export const AGENT_IDS: AgentId[] = Object.keys(TEMPLATES.agents) as AgentId[];
export const PHASE_TEMPLATE_IDS: PhaseTemplateId[] = Object.keys(
  TEMPLATES.phases,
) as PhaseTemplateId[];
