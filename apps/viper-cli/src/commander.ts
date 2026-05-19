import { Command } from 'commander';
import { COMMANDS } from './commands';
import { defaultContext, type CommandSpec } from './command-spec';
import { CLI_VERSION } from './version';

export function buildProgram(): Command {
  const program = new Command();
  program
    .name('viper')
    .description('VIPER — phased development workflow for Claude Code')
    .version(CLI_VERSION);

  for (const spec of COMMANDS) registerSpec(program, spec);

  return program;
}

function registerSpec(program: Command, spec: CommandSpec): void {
  const cmd = program.command(spec.name).description(spec.describe);
  const configured = spec.configure ? spec.configure(cmd) : cmd;

  configured.action(async (...actionArgs) => {
    const commandInstance = actionArgs[actionArgs.length - 1] as Command;
    const positional = actionArgs.slice(0, -2) as string[];
    const opts = commandInstance.opts<Record<string, unknown>>();
    const exitCode = await spec.run(opts, positional, defaultContext());
    if (typeof exitCode === 'number' && exitCode !== 0) {
      process.exitCode = exitCode;
    }
  });
}
