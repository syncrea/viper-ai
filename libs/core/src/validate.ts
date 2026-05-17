import {
  PHASES,
  parsePhaseDoc,
  type Phase,
  type ValidationError,
  type ValidationWarning,
} from '@viper-ai/schema';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { isIdeaDirName, listIdeaDirs, parseDirName } from './ideas';
import { ideaDir, phaseFile, viperDir } from './paths';

export interface FileValidation {
  path: string;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidateResult {
  ok: boolean;
  files: FileValidation[];
  totals: { errors: number; warnings: number };
}

const PHASE_FILE_RE = /^(vision|investigation|plan|execution|review)\.md$/;

function phaseFromFilename(name: string): Phase | null {
  const m = PHASE_FILE_RE.exec(name);
  return m ? (m[1] as Phase) : null;
}

async function fileExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function pathKind(p: string): Promise<'file' | 'dir' | 'missing'> {
  try {
    const stat = await fs.stat(p);
    return stat.isDirectory() ? 'dir' : 'file';
  } catch {
    return 'missing';
  }
}

async function collectFilesUnder(root: string): Promise<string[]> {
  const files: string[] = [];
  const ideas = await listIdeaDirs(root);
  for (const idea of ideas) {
    for (const phase of PHASES) {
      const p = phaseFile(root, idea.dirName, phase as Phase);
      if (await fileExists(p)) files.push(p);
    }
  }
  return files;
}

async function collectFilesInIdeaDir(dir: string): Promise<string[]> {
  const files: string[] = [];
  let entries: string[];
  try {
    entries = await fs.readdir(dir);
  } catch {
    return files;
  }
  for (const name of entries) {
    if (phaseFromFilename(name)) files.push(path.join(dir, name));
  }
  return files;
}

async function crossFileChecks(
  filePath: string,
  root: string,
): Promise<{ errors: ValidationError[]; warnings: ValidationWarning[] }> {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];
  const content = await fs.readFile(filePath, 'utf8');
  const parsed = parsePhaseDoc(content, { path: filePath });
  errors.push(...parsed.errors);
  warnings.push(...parsed.warnings);

  const fm = parsed.frontmatter;
  if (!fm) return { errors, warnings };

  const containingDir = path.basename(path.dirname(filePath));
  if (isIdeaDirName(containingDir) && fm.viper.idea !== containingDir) {
    errors.push({
      code: 'PHASE_DIR_MISMATCH',
      path: filePath,
      message: `frontmatter.idea "${fm.viper.idea}" does not match containing directory "${containingDir}"`,
    });
  }

  const fileName = path.basename(filePath);
  const expectedPhase = phaseFromFilename(fileName);
  if (expectedPhase && fm.viper.phase !== expectedPhase) {
    errors.push({
      code: 'PHASE_DIR_MISMATCH',
      path: filePath,
      message: `frontmatter.phase "${fm.viper.phase}" does not match filename phase "${expectedPhase}"`,
    });
  }

  for (const upstreamRel of fm.viper.upstream ?? []) {
    const upstreamAbs = path.resolve(root, upstreamRel);
    if (!(await fileExists(upstreamAbs))) {
      errors.push({
        code: 'UPSTREAM_NOT_FOUND',
        path: filePath,
        message: `Upstream "${upstreamRel}" not found on disk`,
      });
      continue;
    }
    try {
      const upstreamContent = await fs.readFile(upstreamAbs, 'utf8');
      const upstreamParsed = parsePhaseDoc(upstreamContent, {
        path: upstreamAbs,
      });
      const upstreamStatus = upstreamParsed.frontmatter?.viper.status;
      if (upstreamStatus && upstreamStatus !== 'complete') {
        errors.push({
          code: 'UPSTREAM_INCOMPLETE',
          path: filePath,
          message: `Upstream "${upstreamRel}" has status "${upstreamStatus}" (must be "complete")`,
        });
      }
    } catch {
      errors.push({
        code: 'UPSTREAM_NOT_FOUND',
        path: filePath,
        message: `Upstream "${upstreamRel}" could not be read`,
      });
    }
  }

  return { errors, warnings };
}

export interface ValidateOptions {
  /** Root of the project (where .viper/ lives). */
  root: string;
  /** Optional target: file, idea dir, or undefined for full tree. */
  target?: string;
}

export async function validatePath(
  opts: ValidateOptions,
): Promise<ValidateResult> {
  const { root } = opts;
  const filesToCheck: string[] = [];

  if (!opts.target) {
    filesToCheck.push(...(await collectFilesUnder(root)));
  } else {
    const targetAbs = path.resolve(root, opts.target);
    const kind = await pathKind(targetAbs);
    if (kind === 'missing') {
      return {
        ok: false,
        files: [
          {
            path: opts.target,
            errors: [
              {
                code: 'UPSTREAM_NOT_FOUND',
                path: opts.target,
                message: `Path not found: ${opts.target}`,
              },
            ],
            warnings: [],
          },
        ],
        totals: { errors: 1, warnings: 0 },
      };
    }
    if (kind === 'file') {
      filesToCheck.push(targetAbs);
    } else {
      const inside = path.relative(viperDir(root), targetAbs);
      const isIdea =
        !inside.startsWith('..') &&
        !path.isAbsolute(inside) &&
        inside !== '' &&
        isIdeaDirName(inside.split(path.sep)[0]) &&
        path.basename(targetAbs) === inside.split(path.sep)[0];
      if (isIdea) {
        const parsed = parseDirName(path.basename(targetAbs));
        if (parsed) {
          filesToCheck.push(
            ...(await collectFilesInIdeaDir(
              ideaDir(root, path.basename(targetAbs)),
            )),
          );
        }
      } else {
        // Treat as arbitrary directory: walk all phase files inside it.
        filesToCheck.push(...(await collectFilesInIdeaDir(targetAbs)));
        // Also descend one level into subdirs that look like idea dirs.
        try {
          const entries = await fs.readdir(targetAbs, { withFileTypes: true });
          for (const entry of entries) {
            if (entry.isDirectory() && isIdeaDirName(entry.name)) {
              filesToCheck.push(
                ...(await collectFilesInIdeaDir(
                  path.join(targetAbs, entry.name),
                )),
              );
            }
          }
        } catch {
          // ignore
        }
      }
    }
  }

  const files: FileValidation[] = [];
  let errorTotal = 0;
  let warnTotal = 0;
  for (const file of filesToCheck) {
    const { errors, warnings } = await crossFileChecks(file, root);
    errorTotal += errors.length;
    warnTotal += warnings.length;
    files.push({ path: file, errors, warnings });
  }

  return {
    ok: errorTotal === 0,
    files,
    totals: { errors: errorTotal, warnings: warnTotal },
  };
}
