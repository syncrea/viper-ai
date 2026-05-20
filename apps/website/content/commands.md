---
section:
  id: '03'
  kicker: 'CLI Reference'
  title: 'viper(1)'
  intro: 'Two bins land on your `$PATH`: `viper` (the CLI) and `viper-mcp` (the stdio server Claude Code spawns via .mcp.json).'
commands:
  - name: viper init
    flags: '[--targets claude-code,cursor,…] [--with-hooks] [--strict-hooks] [--force] [--non-interactive]'
    desc: Install harness artifacts into the current project. Default (no --targets) is Claude Code only; multi-tool writes .viperrc.json for uninstall.
    example: |
      $ viper init --with-hooks
        ✓ .claude/skills/viper-1-vision
        ✓ .claude/skills/viper-2-investigate
        ✓ .claude/skills/viper-3-plan
        ✓ .claude/skills/viper-4-execute
        ✓ .claude/skills/viper-5-review
        ✓ .claude/agents/viper-{ideator,investigator,executor}
        ✓ .mcp.json (merged)
        ✓ .viper/ initialized
  - name: viper new
    flags: '[slug] [--phases vision,plan,…] [--author email]'
    desc: Atomically scaffold .viper/NNN-<slug>/ with the selected phase files. Numbering is deterministic.
    example: |
      $ viper new add-streaming
        ✓ .viper/001-add-streaming/
            investigation.md  (draft)
            plan.md           (draft)
            execution.md      (draft)
            review.md         (draft)
  - name: viper list
    flags: '[--json] [--status draft|in-progress|complete]'
    desc: List ideas with their current-phase status. TUI table in a terminal, JSON in pipes.
    example: |
      $ viper list
        001  add-streaming   I:complete  P:in-progress
        002  refactor-auth   V:complete  I:draft
  - name: viper status
    flags: '<idea> [--json] [--phase vision|…]'
    desc: 'Detailed per-phase view: status, task progress, error/warning counts, deviation + note counts.'
    example: |
      $ viper status 001
        add-streaming
        V  ━━━━━━━━━━  complete
        I  ━━━━━━━━━━  complete
        P  ━━━━━━━░░░  in-progress  18/24 tasks
  - name: viper validate
    flags: '[path] [--json] [--strict]'
    desc: Run the validator engine. File, idea dir, or whole tree. Catches structural drift before it spreads.
    example: |
      $ viper validate
        OK     .viper/001-add-streaming/vision.md
        ERROR  plan.md:23  TASK_DAG_CYCLE  T1.2.3 → T1.2.5 → T1.2.3
        WARN   plan.md:7   SECTION_EMPTY   "Acceptance Criteria"
  - name: viper migrate
    flags: '[--dry-run] [--json]'
    desc: Walk every phase doc and run schema migrations. v1 is current; framework wired for future versions.
    example: |
      $ viper migrate --dry-run
        OK     12 files at schema v1 (no-op)
  - name: viper uninstall
    flags: '[--no-keep-docs]'
    desc: Remove skills, agents, MCP entry, and PostToolUse hook. Preserves unrelated .mcp.json servers.
    example: |
      $ viper uninstall
        ✓ removed .claude/skills/viper-*
        ✓ removed .claude/agents/viper-*
        ✓ unmerged .mcp.json
        ⏵ kept .viper/ (use --no-keep-docs to remove)
---
