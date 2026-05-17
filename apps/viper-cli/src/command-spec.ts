import type { Command } from 'commander';

export interface CommandContext {
  cwd: string;
  isTTY: boolean;
  stdout: NodeJS.WriteStream;
  stderr: NodeJS.WriteStream;
}

export interface CommandSpec {
  name: string;
  describe: string;
  /**
   * Add options/arguments/aliases. Receives a freshly-registered sub-command;
   * may mutate it or return a new one.
   */
  configure?: (cmd: Command) => Command;
  /**
   * Implementation. Receives parsed options + positional args. Return the
   * desired process exit code; void is treated as 0.
   */
  run: (
    opts: Record<string, unknown>,
    args: string[],
    ctx: CommandContext,
  ) => Promise<number | void> | number | void;
}

export function defaultContext(): CommandContext {
  return {
    cwd: process.cwd(),
    isTTY: Boolean(process.stdout.isTTY),
    stdout: process.stdout,
    stderr: process.stderr,
  };
}
