import { installViper, type InstallResult } from '@viper-ai/core';
import {
  Alert,
  Box,
  ConfirmInput,
  MultiSelect,
  Select,
  Spinner,
  StatusMessage,
  Text,
  useApp,
} from '@wolf-tui/react';
import React, { useEffect, useState } from 'react';
import { Banner } from '../shared/Banner.js';
import type { TuiContext, TuiResult } from '../types.js';

type AgentToolId = 'claude-code' | 'cursor' | 'opencode' | 'pi';

type Step =
  | 'banner'
  | 'targets'
  | 'hooks'
  | 'confirm'
  | 'install'
  | 'summary'
  | 'cancelled';

type HookChoice = 'none' | 'advisory' | 'strict';

interface InitWizardProps {
  ctx: TuiContext;
  onDone?: (result: TuiResult) => void;
}

const DEFAULT_TARGETS: AgentToolId[] = ['claude-code'];

const TARGET_OPTIONS: Array<{ label: string; value: AgentToolId }> = [
  { label: 'Claude Code', value: 'claude-code' },
  { label: 'Cursor', value: 'cursor' },
  { label: 'OpenCode', value: 'opencode' },
  { label: 'Pi', value: 'pi' },
];

const HOOK_OPTIONS: Array<{ label: string; value: HookChoice }> = [
  { label: 'No hook (recommended for first try)', value: 'none' },
  {
    label: 'Advisory — warn-only on Write/Edit under .viper/',
    value: 'advisory',
  },
  { label: 'Strict — block on errors', value: 'strict' },
];

export const InitWizard: React.FC<InitWizardProps> = ({ ctx, onDone }) => {
  const { exit } = useApp();
  const [step, setStep] = useState<Step>('banner');
  const [targets, setTargets] = useState<AgentToolId[]>([...DEFAULT_TARGETS]);
  const [targetError, setTargetError] = useState<string | null>(null);
  const [hooks, setHooks] = useState<HookChoice>('none');
  const [installResult, setInstallResult] = useState<InstallResult | null>(
    null,
  );
  const [installError, setInstallError] = useState<string | null>(null);

  useEffect(() => {
    if (step !== 'banner') return;
    const t = setTimeout(() => setStep('targets'), 2200);
    return () => clearTimeout(t);
  }, [step]);

  useEffect(() => {
    if (step !== 'install') return;
    let cancelled = false;
    (async () => {
      try {
        const result = await installViper({
          root: ctx.cwd,
          targets,
          withHooks: hooks !== 'none',
          strictHooks: hooks === 'strict',
        });
        if (!cancelled) {
          setInstallResult(result);
          setStep('summary');
        }
      } catch (e) {
        if (!cancelled) {
          setInstallError(e instanceof Error ? e.message : String(e));
          setStep('summary');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [step, ctx.cwd, targets, hooks]);

  const finish = (exitCode: number, message?: string) => {
    if (onDone) onDone({ exitCode, message });
    else exit();
  };

  // Auto-exit after a successful install — the rendered summary stays on
  // screen as the terminal's last frame, no key press needed.
  useEffect(() => {
    if (step !== 'summary' || installError || !installResult) return;
    finish(installResult.warnings.length ? 2 : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, installResult, installError]);

  if (step === 'banner') {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Banner />
        <Text style={{ color: 'gray' }}>
          Setting up phased development workflow in {ctx.cwd}
        </Text>
      </Box>
    );
  }

  if (step === 'targets') {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Banner compact />
        <Text style={{ fontWeight: 'bold' }}>Agent tools to install</Text>
        <Text style={{ color: 'gray' }}>
          All VIPER skills and subagents are included · space toggles · enter
          confirms
        </Text>
        <MultiSelect
          options={TARGET_OPTIONS}
          defaultValue={[...DEFAULT_TARGETS]}
          onSubmit={(picked: string[]) => {
            if (picked.length === 0) {
              setTargetError('Select at least one agent tool');
              return;
            }
            setTargetError(null);
            setTargets(picked as AgentToolId[]);
            setStep('hooks');
          }}
        />
        {targetError ? (
          <Text style={{ color: 'red' }}>{targetError}</Text>
        ) : null}
      </Box>
    );
  }

  if (step === 'hooks') {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Banner compact />
        <Text style={{ fontWeight: 'bold' }}>PostToolUse validation hook</Text>
        <Text style={{ color: 'gray' }}>
          Runs `viper validate` after edits to a doc under .viper/ (Claude Code
          and Cursor).
        </Text>
        <Select
          options={HOOK_OPTIONS}
          onChange={(value: string) => {
            setHooks(value as HookChoice);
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
        <Text style={{ fontWeight: 'bold' }}>Ready to install</Text>
        <Text>
          Targets: <Text style={{ color: 'green' }}>{targets.join(', ')}</Text>,
          hook: <Text style={{ color: 'green' }}>{hooks}</Text>
        </Text>
        <Box>
          <Text>Proceed? </Text>
          <ConfirmInput
            onConfirm={() => setStep('install')}
            onCancel={() => {
              setStep('cancelled');
              finish(0, 'Cancelled — no files written.');
            }}
          />
        </Box>
      </Box>
    );
  }

  if (step === 'install') {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Banner compact />
        <Spinner type="dots" label="Installing VIPER..." />
      </Box>
    );
  }

  if (step === 'cancelled') {
    return <StatusMessage variant="warning">Cancelled.</StatusMessage>;
  }

  // summary
  if (installError) {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Banner compact />
        <Alert variant="error" title="Install failed">
          {installError}
        </Alert>
        <Box>
          <Text>Press y to acknowledge </Text>
          <ConfirmInput
            onConfirm={() => finish(1, installError)}
            onCancel={() => finish(1, installError)}
          />
        </Box>
      </Box>
    );
  }

  const result = installResult!;
  return (
    <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
      <Banner compact />
      <Alert variant="success" title="VIPER installed">
        {`${result.created.length} created · ${result.merged.length} merged · ${result.skipped.length} skipped · ${result.warnings.length} warnings`}
      </Alert>
      {result.warnings.length > 0 && (
        <Box style={{ flexDirection: 'column' }}>
          {result.warnings.map((w, i) => (
            <Text key={i} style={{ color: 'yellow' }}>
              ! {w}
            </Text>
          ))}
        </Box>
      )}
      <Text style={{ color: 'gray' }}>
        Next: try `/viper-1-vision` in your agent tool, or `viper new
        &lt;slug&gt; --non-interactive`.
      </Text>
    </Box>
  );
};
