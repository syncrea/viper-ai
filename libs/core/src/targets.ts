import {
  AGENT_TOOL_IDS,
  availableTransformers,
  hasTransformerForTarget,
  type AgentToolId,
} from '@viper-ai/harness';

/**
 * Parse a comma-separated `--targets` value and validate against v1 tool IDs.
 * Fails fast on unknown IDs or empty lists.
 */
export function parseTargetList(raw: string): AgentToolId[] {
  const parts = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    throw new Error('--targets requires at least one agent tool id');
  }

  const seen = new Set<string>();
  const out: AgentToolId[] = [];
  const unknown: string[] = [];

  for (const id of parts) {
    if (!AGENT_TOOL_IDS.includes(id as AgentToolId)) {
      unknown.push(id);
      continue;
    }
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id as AgentToolId);
  }

  if (unknown.length > 0) {
    throw new Error(
      `unknown target id(s): ${unknown.join(', ')}; allowed: ${AGENT_TOOL_IDS.join(', ')}`,
    );
  }

  return out;
}

/** Ensure every selected target has a harness transformer before writing files. */
export function assertTransformersAvailable(
  targets: readonly AgentToolId[],
): void {
  const missing = targets.filter((t) => !hasTransformerForTarget(t));
  if (missing.length === 0) return;
  throw new Error(
    `No harness transformer for: ${missing.join(', ')}. ` +
      `Available in this release: ${availableTransformers().join(', ')}`,
  );
}
