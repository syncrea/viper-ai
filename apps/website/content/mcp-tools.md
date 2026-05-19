---
section:
  id: '04'
  kicker: 'MCP Tools'
  title: '12 stdio tools. Thin adapters over the same core lib the CLI uses.'
  outro: "Skills probe `viper_ping` at boot and shell out to `viper <subcommand>` if the MCP server isn't reachable. Graceful degradation."
tools:
  - name: viper_ping
    desc: 'Capability probe. Returns { ok, version, cwd }.'
  - name: viper_validate
    desc: Validate a phase file, idea dir, or the whole tree.
  - name: viper_list_ideas
    desc: List ideas with per-phase status.
  - name: viper_get_phase
    desc: Read a phase doc; returns parsed frontmatter, sections, tasks, issues.
  - name: viper_create_idea
    desc: Atomically create a new idea scaffold from templates.
  - name: viper_set_status
    desc: Set viper.status on a phase doc; refresh updated.
  - name: viper_advance_phase
    desc: Verify from.status == complete; create to.md from template if missing.
  - name: viper_ensure_phase
    desc: Create a phase doc from template if missing.
  - name: viper_search_tasks
    desc: Cross-idea task search by query, agent, idea, depends, status.
  - name: viper_record_event
    desc: Append task_start / task_done / deviation / note to per-agent JSONL.
  - name: viper_merge_execution
    desc: Project per-agent JSONL events into canonical execution.md. Idempotent.
  - name: viper_detect_spec_tools
    desc: Detect OpenSpec / SpecKit / GSD in the current project.
---
