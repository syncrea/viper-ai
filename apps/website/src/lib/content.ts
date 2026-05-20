import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import matter from 'gray-matter';

const CONTENT_DIR = join(process.cwd(), 'content');

function load<T>(file: string): T {
  const raw = readFileSync(join(CONTENT_DIR, file), 'utf8');
  return matter(raw).data as T;
}

export interface NavLink {
  href: string;
  label: string;
}

export interface TerminalLine {
  text: string;
  kind: 'cmd' | 'out' | 'ok';
}

export interface SiteContent {
  title: string;
  description: string;
  versionLabel: string;
  nav: NavLink[];
  github: string;
  npm: string;
  syncrea: string;
  license: string;
  hero: {
    kicker: string;
    headline: string;
    subhead: string;
    installCommand: string;
    metaLine: string;
  };
  terminal: { lines: TerminalLine[] };
  install: {
    kicker: string;
    headline: string;
    headlineAccent: string;
    body: string;
    command: string;
  };
}

export interface Phase {
  letter: string;
  name: string;
  optional?: boolean;
  blurb: string;
  artifact: string;
  sections: string[];
}

export interface PhasesContent {
  section: {
    id: string;
    kicker: string;
    title: string;
    intro: string;
    flow: { label: string; value: string }[];
  };
  phases: Phase[];
}

export interface Principle {
  name: string;
  blurb: string;
}

export interface PrinciplesContent {
  section: { id: string; kicker: string; title: string };
  principles: Principle[];
}

export interface Command {
  name: string;
  flags: string;
  desc: string;
  example: string;
}

export interface CommandsContent {
  section: { id: string; kicker: string; title: string; intro: string };
  commands: Command[];
}

export interface McpTool {
  name: string;
  desc: string;
}

export interface McpToolsContent {
  section: { id: string; kicker: string; title: string; outro: string };
  tools: McpTool[];
}

export interface Integration {
  name: string;
  status: 'shipping' | 'planned' | 'evaluating';
  blurb: string;
}

export interface IntegrationsContent {
  section: { id: string; kicker: string; title: string };
  integrations: Integration[];
}

export interface HarnessArtifactKind {
  kind: string;
  standard: string;
  schema: string;
  description: string;
}

export interface HarnessTarget {
  id: string;
  transformer: string;
  note: string;
}

export interface HarnessExample {
  title: string;
  code: string;
}

export interface HarnessApiEntry {
  name: string;
  desc: string;
}

export interface HarnessContent {
  section: { id: string; kicker: string; title: string };
  intro: string;
  purpose: string[];
  npm: { package: string; install: string; note: string };
  artifactKinds: HarnessArtifactKind[];
  schemasNote: string;
  targets: HarnessTarget[];
  api: HarnessApiEntry[];
  examples: HarnessExample[];
  cliNote: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface FaqContent {
  section: { id: string; kicker: string; title: string };
  items: FaqItem[];
}

export const getSite = (): SiteContent => load<SiteContent>('site.md');
export const getPhases = (): PhasesContent => load<PhasesContent>('phases.md');
export const getPrinciples = (): PrinciplesContent =>
  load<PrinciplesContent>('principles.md');
export const getCommands = (): CommandsContent =>
  load<CommandsContent>('commands.md');
export const getMcpTools = (): McpToolsContent =>
  load<McpToolsContent>('mcp-tools.md');
export const getIntegrations = (): IntegrationsContent =>
  load<IntegrationsContent>('integrations.md');
export const getHarness = (): HarnessContent =>
  load<HarnessContent>('harness.md');
export const getFaq = (): FaqContent => load<FaqContent>('faq.md');
