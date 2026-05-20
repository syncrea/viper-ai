import {
  findIdea,
  getIdeaDetail,
  taskProgressPhase,
  type IdeaDetail,
} from '@viper-ai/core';
import { PHASES, type Phase } from '@viper-ai/schema';
import {
  Alert,
  Box,
  ProgressBar,
  StatusMessage,
  Text,
  useApp,
  useInput,
} from '@wolf-tui/react';
import React, { useEffect, useState } from 'react';
import { Banner } from '../shared/Banner.js';
import type { TuiContext, TuiResult } from '../types.js';

interface StatusViewProps {
  ctx: TuiContext;
  onDone?: (result: TuiResult) => void;
}

function colorForStatus(status: string | undefined): string {
  switch (status) {
    case 'complete':
      return 'green';
    case 'in-progress':
      return 'yellow';
    case 'draft':
      return 'gray';
    default:
      return 'white';
  }
}

export const StatusView: React.FC<StatusViewProps> = ({ ctx, onDone }) => {
  const { exit } = useApp();
  const idOrSlug = (ctx.args[0] as string | undefined) ?? '';
  const [detail, setDetail] = useState<IdeaDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!idOrSlug) {
      setError('viper status requires an idea slug or number');
      return;
    }
    let cancelled = false;
    findIdea(ctx.cwd, idOrSlug)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          setError(`No idea matched "${idOrSlug}"`);
          return;
        }
        return getIdeaDetail(ctx.cwd, found.dirName).then((d) => {
          if (!cancelled) setDetail(d);
        });
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [ctx.cwd, idOrSlug]);

  useInput((input, key) => {
    if (input === 'q' || key.escape) {
      onDone?.({ exitCode: error ? 1 : 0 });
      exit();
    }
  });

  if (error) {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Alert variant="error" title="Status failed">
          {error}
        </Alert>
        <Text style={{ color: 'gray' }}>q · esc to exit</Text>
      </Box>
    );
  }

  if (!detail) {
    return (
      <Box style={{ padding: 1 }}>
        <Text>Loading…</Text>
      </Box>
    );
  }

  const progressPhase = taskProgressPhase(detail);

  return (
    <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
      <Banner compact />
      <Text style={{ fontWeight: 'bold' }}>{detail.dirName}</Text>
      <Text style={{ color: 'gray' }}>{detail.path}</Text>

      <Box style={{ flexDirection: 'column', marginY: 1 }}>
        {PHASES.map((phase: Phase) => {
          const p = detail.phases[phase];
          if (!p.exists) {
            return (
              <Box key={phase}>
                <Text style={{ width: 16, color: 'gray' }}>{phase}</Text>
                <Text style={{ color: 'gray' }}>—</Text>
              </Box>
            );
          }
          const showProgress =
            phase === progressPhase &&
            p.taskTotal !== undefined &&
            p.taskTotal > 0;
          const pct = showProgress
            ? Math.round(((p.taskDone ?? 0) / (p.taskTotal as number)) * 100)
            : 0;
          return (
            <Box key={phase}>
              <Text style={{ width: 16 }}>{phase}</Text>
              <Text style={{ width: 14, color: colorForStatus(p.status) }}>
                {p.status ?? '?'}
              </Text>
              {showProgress ? (
                <Box style={{ width: 30 }}>
                  <ProgressBar value={pct} />
                  <Text style={{ marginLeft: 1 }}>
                    {' '}
                    {p.taskDone}/{p.taskTotal}
                  </Text>
                </Box>
              ) : null}
              {p.errorCount > 0 ? (
                <Text style={{ color: 'red' }}> {p.errorCount} err</Text>
              ) : null}
              {p.warningCount > 0 ? (
                <Text style={{ color: 'yellow' }}> {p.warningCount} warn</Text>
              ) : null}
            </Box>
          );
        })}
      </Box>

      {(detail.deviationCount > 0 || detail.noteCount > 0) && (
        <StatusMessage variant="info">
          {detail.deviationCount} deviations · {detail.noteCount} notes
        </StatusMessage>
      )}
      <Text style={{ color: 'gray' }}>q · esc to exit</Text>
    </Box>
  );
};
