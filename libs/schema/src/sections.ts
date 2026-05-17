import type { Phase } from './frontmatter';

export const SECTIONS: Record<Phase, string[]> = {
  vision: [
    'Summary',
    'Problem & Motivation',
    'Explored Variants',
    'Selected Direction',
    'Key Decisions',
    'Open Questions for Next Phase',
    'References',
  ],
  investigation: [
    'Vocabulary',
    'Current State',
    'Constraints & Dependencies',
    'External Dependencies',
    'Risks & Unknowns',
    'Recommendations for Plan',
  ],
  plan: [
    'Scope',
    'Strategy',
    'Backwards Compatibility & Migration',
    'Feature Flags / Isolation',
    'Features',
    'Parallel Execution Map',
    'Acceptance Criteria',
  ],
  execution: ['Status', 'Change Log', 'Plan Deviations', 'Notes'],
  review: [
    'Summary',
    'Demo Walkthrough',
    'Deviations from Plan',
    'Loose Ends / Follow-ups',
  ],
};
