import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { viperDir } from './paths';
import {
  ideaDirName,
  isIdeaDirName,
  listIdeaDirs,
  nextIdeaNumber,
  slugify,
} from './ideas';

export interface IdeaFileContext {
  number: string;
  slug: string;
  dirName: string;
}

export type IdeaFiles =
  | Record<string, string>
  | ((
      ctx: IdeaFileContext,
    ) => Record<string, string> | Promise<Record<string, string>>);

export interface CreateIdeaInput {
  root: string;
  slug: string;
  files: IdeaFiles;
}

export interface CreateIdeaResult {
  number: string;
  slug: string;
  dirName: string;
  path: string;
  written: string[];
}

const randomSuffix = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/**
 * Atomically create a new idea directory.
 *
 * Strategy: build a fully-populated staging directory under
 * `.viper/.tmp-<random>`, then `rename` it to `.viper/NNN-slug`.
 * If the rename fails because the destination exists (race), re-scan for the
 * next number and retry once.
 */
export async function createIdea(
  input: CreateIdeaInput,
): Promise<CreateIdeaResult> {
  const slug = slugify(input.slug);
  const baseDir = viperDir(input.root);
  await fs.mkdir(baseDir, { recursive: true });

  for (let attempt = 0; attempt < 2; attempt++) {
    const number = await nextIdeaNumber(input.root);
    const dirName = ideaDirName(number, slug);
    const finalPath = path.join(baseDir, dirName);

    if (!isIdeaDirName(dirName)) {
      throw new Error(`Computed dirName "${dirName}" is invalid`);
    }

    const collisions = (await listIdeaDirs(input.root)).filter(
      (i) => i.slug === slug,
    );
    if (collisions.length) {
      throw new Error(
        `Slug "${slug}" already in use by ${collisions[0].dirName}`,
      );
    }

    const stagingPath = path.join(
      baseDir,
      `.tmp-${number}-${slug}-${randomSuffix()}`,
    );
    await fs.mkdir(stagingPath, { recursive: true });
    const filesMap =
      typeof input.files === 'function'
        ? await input.files({ number, slug, dirName })
        : input.files;
    const written: string[] = [];
    for (const [relPath, content] of Object.entries(filesMap)) {
      const filePath = path.join(stagingPath, relPath);
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, content, 'utf8');
      written.push(path.join(finalPath, relPath));
    }

    try {
      await fs.rename(stagingPath, finalPath);
      return { number, slug, dirName, path: finalPath, written };
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code === 'EEXIST' || code === 'ENOTEMPTY') {
        await fs.rm(stagingPath, { recursive: true, force: true });
        continue;
      }
      await fs.rm(stagingPath, { recursive: true, force: true });
      throw e;
    }
  }

  throw new Error('Failed to allocate idea number after retry');
}
