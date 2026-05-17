import { render } from '@wolf-tui/react';
import React from 'react';
import { InitWizard } from './init/InitWizard.js';
import { ListView } from './list/ListView.js';
import { NewWizard } from './new/NewWizard.js';
import { StatusView } from './status/StatusView.js';
import type { TuiContext, TuiResult, TuiView } from './types.js';

export async function runTui(
  view: TuiView,
  ctx: TuiContext,
): Promise<TuiResult> {
  switch (view) {
    case 'init':
      return mount(<InitWizard ctx={ctx} />, ctx);
    case 'new':
      return mount(<NewWizard ctx={ctx} />, ctx);
    case 'list':
      return mount(<ListView ctx={ctx} />, ctx);
    case 'status':
      return mount(<StatusView ctx={ctx} />, ctx);
  }
}

async function mount(
  element: React.ReactElement,
  ctx: TuiContext,
): Promise<TuiResult> {
  return new Promise<TuiResult>((resolve, reject) => {
    let pending: TuiResult = { exitCode: 0 };
    const instance = render(
      React.cloneElement(
        element as React.ReactElement<{ onDone?: (r: TuiResult) => void }>,
        {
          onDone: (r: TuiResult) => {
            pending = r;
            instance.unmount();
          },
        },
      ),
      {
        stdout: ctx.stdout,
        stdin: ctx.stdin,
        stderr: ctx.stderr,
        patchConsole: false,
      },
    );
    instance
      .waitUntilExit()
      .then(() => {
        if (pending.message) ctx.stdout.write(pending.message + '\n');
        resolve(pending);
      })
      .catch(reject);
  });
}
