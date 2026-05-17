import * as fs from 'node:fs/promises';
import { viperDir, ideaDir } from './paths';

const DIR_NAME_RE = /^(?<number>\d{3})-(?<slug>[a-z0-9][a-z0-9-]*)$/;
const RAW_SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;

export interface IdeaDir {
  number: string;
  slug: string;
  dirName: string;
  path: string;
}

export function parseDirName(
  name: string,
): { number: string; slug: string } | null {
  const m = DIR_NAME_RE.exec(name);
  if (!m || !m.groups) return null;
  return { number: m.groups.number, slug: m.groups.slug };
}

export function isIdeaDirName(name: string): boolean {
  return DIR_NAME_RE.test(name);
}

export async function listIdeaDirs(root: string): Promise<IdeaDir[]> {
  const dir = viperDir(root);
  let entries: import('node:fs').Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw e;
  }
  const ideas: IdeaDir[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const parsed = parseDirName(entry.name);
    if (!parsed) continue;
    ideas.push({
      number: parsed.number,
      slug: parsed.slug,
      dirName: entry.name,
      path: ideaDir(root, entry.name),
    });
  }
  ideas.sort((a, b) => a.number.localeCompare(b.number));
  return ideas;
}

export async function nextIdeaNumber(root: string): Promise<string> {
  const ideas = await listIdeaDirs(root);
  if (ideas.length === 0) return '001';
  const max = Math.max(...ideas.map((i) => Number.parseInt(i.number, 10)));
  return String(max + 1).padStart(3, '0');
}

export function slugify(input: string): string {
  const slug = input
    .toLowerCase()
    .trim()
    .replace(/[\s_/]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!slug) throw new Error(`Cannot slugify "${input}" — empty result`);
  if (!RAW_SLUG_RE.test(slug)) {
    throw new Error(`Slug "${slug}" must match ${RAW_SLUG_RE}`);
  }
  return slug;
}

export function ideaDirName(number: string, slug: string): string {
  return `${number}-${slug}`;
}
