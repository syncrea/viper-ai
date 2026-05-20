import type { AgentToolId } from '../types';
import type { TransformFn } from '../transform';
import { claudeCodeTransformer } from './claude-code';
import { cursorTransformer } from './cursor';
import { opencodeTransformer } from './opencode';
import { piTransformer } from './pi';

const TRANSFORMERS: Partial<Record<AgentToolId, TransformFn>> = {
  'claude-code': claudeCodeTransformer,
  cursor: cursorTransformer,
  opencode: opencodeTransformer,
  pi: piTransformer,
};

/** Target IDs with a registered harness transformer in this release. */
export function availableTransformers(): readonly AgentToolId[] {
  return Object.keys(TRANSFORMERS) as AgentToolId[];
}

export function getTransformerForTarget(target: AgentToolId): TransformFn {
  const fn = TRANSFORMERS[target];
  if (!fn) {
    throw new Error(
      `No harness transformer for "${target}" yet. Available: ${availableTransformers().join(', ')}`,
    );
  }
  return fn;
}

export function hasTransformerForTarget(target: AgentToolId): boolean {
  return target in TRANSFORMERS;
}
