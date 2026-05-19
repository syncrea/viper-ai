import {
  assertRequiredPhases,
  createIdea,
  REQUIRED_PHASES,
  upstreamYamlForScaffold,
  type CreateIdeaResult,
  type IdeaFileContext,
} from '@viper-ai/core';
import { PHASES, type Phase } from '@viper-ai/schema';
import { TEMPLATES, loadTemplate } from '@viper-ai/templates';
import {
  Alert,
  Box,
  ConfirmInput,
  MultiSelect,
  Spinner,
  StatusMessage,
  Text,
  TextInput,
} from '@wolf-tui/react';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import React, { useEffect, useState } from 'react';
import { Banner } from '../shared/Banner.js';
import type { TuiContext, TuiResult } from '../types.js';

const execAsync = promisify(exec);

type Step =
  | 'slug'
  | 'phases'
  | 'author'
  | 'confirm'
  | 'creating'
  | 'summary'
  | 'cancelled';

const PHASE_OPTIONS = PHASES.map((p) => ({
  label: p === 'vision' ? `${p} (optional)` : p,
  value: p,
}));

interface NewWizardProps {
  ctx: TuiContext;
  onDone?: (result: TuiResult) => void;
}

async function gitUserEmail(cwd: string): Promise<string | undefined> {
  try {
    const { stdout } = await execAsync('git config user.email', { cwd });
    const email = stdout.trim();
    return email || undefined;
  } catch {
    return undefined;
  }
}

export const NewWizard: React.FC<NewWizardProps> = ({ ctx, onDone }) => {
  const initialSlug = (ctx.args[0] as string | undefined) ?? '';
  const [step, setStep] = useState<Step>('slug');
  const [slug, setSlug] = useState(initialSlug);
  const [phases, setPhases] = useState<Phase[]>([...REQUIRED_PHASES]);
  const [author, setAuthor] = useState('');
  const [result, setResult] = useState<CreateIdeaResult | null>(null);
  const [phaseError, setPhaseError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (step === 'slug' && !author) {
      gitUserEmail(ctx.cwd).then((email) => {
        if (!cancelled) setAuthor(email ?? 'unknown@example.com');
      });
    }
    return () => {
      cancelled = true;
    };
  }, [step, author, ctx.cwd]);

  useEffect(() => {
    if (step !== 'creating') return;
    let cancelled = false;
    const now = new Date().toISOString();
    createIdea({
      root: ctx.cwd,
      slug,
      files: async ({ dirName }: IdeaFileContext) => {
        const map: Record<string, string> = {};
        for (const phase of phases) {
          const rel = TEMPLATES.phases[phase];
          map[`${phase}.md`] = await loadTemplate(rel, {
            idea: dirName,
            created: now,
            updated: now,
            author,
            upstream: upstreamYamlForScaffold(dirName, phase, phases),
          });
        }
        return map;
      },
    })
      .then((r) => {
        if (!cancelled) {
          setResult(r);
          setStep('summary');
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
          setStep('summary');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [step, ctx.cwd, slug, phases, author]);

  const finish = (exitCode: number, message?: string) =>
    onDone?.({ exitCode, message });

  if (step === 'slug') {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Banner compact />
        <Text style={{ fontWeight: 'bold' }}>New idea</Text>
        <Text style={{ color: 'gray' }}>
          Enter a slug. Letters, digits, hyphens. e.g. add-streaming
        </Text>
        <TextInput
          placeholder="my-new-idea"
          defaultValue={initialSlug}
          onSubmit={(value: string) => {
            setSlug(value.trim());
            setStep('phases');
          }}
        />
      </Box>
    );
  }

  if (step === 'phases') {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Banner compact />
        <Text style={{ fontWeight: 'bold' }}>Phases to scaffold</Text>
        <Text style={{ color: 'gray' }}>
          Investigate → Plan → Execute → Review are required. Vision is optional
          — space toggles · enter confirms
        </Text>
        <MultiSelect
          options={PHASE_OPTIONS}
          defaultValue={[...REQUIRED_PHASES]}
          onSubmit={(picked: string[]) => {
            try {
              assertRequiredPhases(picked as Phase[]);
            } catch (e) {
              setPhaseError(e instanceof Error ? e.message : String(e));
              return;
            }
            setPhaseError(null);
            setPhases(picked as Phase[]);
            setStep('author');
          }}
        />
        {phaseError ? <Text style={{ color: 'red' }}>{phaseError}</Text> : null}
      </Box>
    );
  }

  if (step === 'author') {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Banner compact />
        <Text style={{ fontWeight: 'bold' }}>Author</Text>
        <Text style={{ color: 'gray' }}>
          Pre-filled from `git config user.email`. Edit if needed; enter
          confirms.
        </Text>
        <TextInput
          defaultValue={author}
          onSubmit={(value: string) => {
            setAuthor(value.trim() || 'unknown@example.com');
            setStep('confirm');
          }}
        />
      </Box>
    );
  }

  if (step === 'confirm') {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Banner compact />
        <Text style={{ fontWeight: 'bold' }}>Ready to create</Text>
        <Text>
          slug: <Text style={{ color: 'green' }}>{slug}</Text>
        </Text>
        <Text>
          phases: <Text style={{ color: 'green' }}>{phases.join(', ')}</Text>
        </Text>
        <Text>
          author: <Text style={{ color: 'green' }}>{author}</Text>
        </Text>
        <Box>
          <Text>Proceed? </Text>
          <ConfirmInput
            onConfirm={() => setStep('creating')}
            onCancel={() => {
              setStep('cancelled');
              finish(0, 'Cancelled — no files written.');
            }}
          />
        </Box>
      </Box>
    );
  }

  if (step === 'creating') {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Banner compact />
        <Spinner type="dots" label={`Creating ${slug}…`} />
      </Box>
    );
  }

  if (step === 'cancelled') {
    return <StatusMessage variant="warning">Cancelled.</StatusMessage>;
  }

  // summary
  if (error) {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Banner compact />
        <Alert variant="error" title="Create failed">
          {error}
        </Alert>
        <Box>
          <Text>Press y to acknowledge </Text>
          <ConfirmInput
            onConfirm={() => finish(1, error)}
            onCancel={() => finish(1, error)}
          />
        </Box>
      </Box>
    );
  }

  const created = result!;
  return (
    <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
      <Banner compact />
      <Alert variant="success" title="Idea created">
        {created.dirName}
      </Alert>
      <Box style={{ flexDirection: 'column' }}>
        {created.written.map((p, i) => (
          <Text key={i} style={{ color: 'gray' }}>
            + {p}
          </Text>
        ))}
      </Box>
      <Text style={{ color: 'gray' }}>
        Next:{' '}
        {phases.includes('vision') ? '/viper-1-vision' : '/viper-2-investigate'}{' '}
        in Claude Code
      </Text>
      <Box>
        <Text>Done. Press any key. </Text>
        <ConfirmInput onConfirm={() => finish(0)} onCancel={() => finish(0)} />
      </Box>
    </Box>
  );
};
