---
title: VIPER — Phased workflow for Claude Code
description: Phased development workflow for Claude Code. Five canonical phases, one artifact each, deterministic validation. Zero slop.
versionLabel: PRE-RELEASE
nav:
  - { href: '#phases', label: 'phases' }
  - { href: '#principles', label: 'principles' }
  - { href: '#cli', label: 'cli' }
  - { href: '#mcp', label: 'mcp' }
  - { href: '#integrations', label: 'integrations' }
  - { href: '#harness', label: 'harness' }
  - { href: '#faq', label: 'faq' }
github: https://github.com/syncrea/viper-ai
npm: https://www.npmjs.com/package/@viper-ai/cli
syncrea: https://syncrea.ch
license: MIT
hero:
  kicker: '[ V·I·P·E·R ] — PHASED DEVELOPMENT WORKFLOW'
  headline: Phased workflow for Claude Code. Combats context rot.
  subhead: Five canonical phases. One addressable artifact per phase. Deterministic validation. Zero slop.
  installCommand: npm install -g @viper-ai/cli && viper init
  metaLine: 'MIT · ships CLI + MCP server + 5 Claude Code skills + 3 subagents'
terminal:
  lines:
    - { text: '$ npm i -g @viper-ai/cli', kind: 'cmd' }
    - { text: '  added 1 package in 2.4s', kind: 'out' }
    - { text: '$ viper init --with-hooks', kind: 'cmd' }
    - { text: '  ✓ .claude/skills/viper-1-vision', kind: 'ok' }
    - { text: '  ✓ .claude/skills/viper-2-investigate', kind: 'ok' }
    - { text: '  ✓ .claude/skills/viper-3-plan', kind: 'ok' }
    - { text: '  ✓ .claude/skills/viper-4-execute', kind: 'ok' }
    - { text: '  ✓ .claude/skills/viper-5-review', kind: 'ok' }
    - { text: '  ✓ .mcp.json merged · 12 tools registered', kind: 'ok' }
    - { text: '$ viper new add-streaming', kind: 'cmd' }
    - { text: '  ⏵ .viper/001-add-streaming/ scaffolded', kind: 'out' }
    - { text: '$ _', kind: 'cmd' }
install:
  kicker: '$ install'
  headline: 'One command.'
  headlineAccent: 'Phased flow on every change.'
  body: 'Requires Node 20+ and a project Claude Code can see. Run it in a fresh repo, type /viper, and start an idea.'
  command: 'npm install -g @viper-ai/cli && viper init'
---
