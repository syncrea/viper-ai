import { summarizeIdeas, type IdeaSummary } from '@viper-ai/core';
import { PHASES } from '@viper-ai/schema';
import {
  Box,
  StatusMessage,
  Table,
  Text,
  useApp,
  useInput,
} from '@wolf-tui/react';
import React, { useEffect, useState } from 'react';
import { Banner } from '../shared/Banner.js';
import type { TuiContext, TuiResult } from '../types.js';

interface ListViewProps {
  ctx: TuiContext;
  onDone?: (result: TuiResult) => void;
}

interface IdeaRow {
  num: string;
  slug: string;
  phase: string;
  status: string;
  [k: string]: string;
}

function rowFromSummary(idea: IdeaSummary): IdeaRow {
  return {
    num: idea.number,
    slug: idea.slug,
    phase: idea.currentPhase ?? '—',
    status: idea.currentStatus ?? '—',
  };
}

export const ListView: React.FC<ListViewProps> = ({ ctx, onDone }) => {
  const { exit } = useApp();
  const [ideas, setIdeas] = useState<IdeaSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    summarizeIdeas({ root: ctx.cwd })
      .then((result) => {
        if (!cancelled) setIdeas(result);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [ctx.cwd]);

  useInput((input, key) => {
    if (input === 'q' || key.escape) {
      onDone?.({ exitCode: 0 });
      exit();
    }
  });

  if (error) {
    return (
      <Box style={{ flexDirection: 'column', padding: 1 }}>
        <StatusMessage variant="error">{error}</StatusMessage>
      </Box>
    );
  }

  if (!ideas) {
    return (
      <Box style={{ padding: 1 }}>
        <Text>Loading…</Text>
      </Box>
    );
  }

  if (ideas.length === 0) {
    return (
      <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
        <Banner compact />
        <StatusMessage variant="info">
          No ideas yet. Try `viper new &lt;slug&gt;` to create one.
        </StatusMessage>
        <Text style={{ color: 'gray' }}>q · esc to exit</Text>
      </Box>
    );
  }

  const rows = ideas.map(rowFromSummary);
  return (
    <Box style={{ flexDirection: 'column', padding: 1, gap: 1 }}>
      <Banner compact />
      <Text style={{ fontWeight: 'bold' }}>
        Ideas under .viper/ ({ideas.length})
      </Text>
      <Table data={rows} columns={['num', 'slug', 'phase', 'status']} />
      <Text style={{ color: 'gray' }}>
        phases: {PHASES.join(' · ')} — q or esc to exit
      </Text>
    </Box>
  );
};
