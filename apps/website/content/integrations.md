---
section:
  id: '05'
  kicker: 'Integrations'
  title: 'Four agent tools in v1. Same VHF, native paths each.'
integrations:
  - name: Claude Code
    status: shipping
    blurb: Default `viper init`. Skills, subagents, merged `.mcp.json`, optional PostToolUse hook. Semver-safe parity with pre-harness installs.
  - name: Cursor
    status: shipping
    blurb: '`viper init --targets cursor` (or wizard). `.cursor/skills/`, agents, MCP, hooks.json v1. Shared `.agents/skills/` when installed with Claude.'
  - name: OpenCode
    status: shipping
    blurb: '`.opencode/skills/`, agents, and `opencode.json` MCP block via `opencodeTransformer`.'
  - name: Pi
    status: shipping
    blurb: 'Partial — skills under `.pi/skills/` and VIPER block in `AGENTS.md`. Subagents and MCP require extensions or another target.'
  - name: Codex CLI
    status: planned
    blurb: TOML subagents and `config.toml` MCP — on the investigation matrix, not in v1 transformers.
  - name: Copilot / Junie
    status: planned
    blurb: Documented in the VHF support matrix; transformers not shipped in this release.
---
