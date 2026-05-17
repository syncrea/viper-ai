import type { CommandSpec } from '../command-spec';
import { initCommand } from './init';
import { listCommand } from './list';
import { migrateCommand } from './migrate';
import { newCommand } from './new';
import { statusCommand } from './status';
import { uninstallCommand } from './uninstall';
import { validateCommand } from './validate';

/**
 * Registry of every viper subcommand. Implementations land here as they're
 * built out (F2). Order is preserved in `--help`.
 */
export const COMMANDS: CommandSpec[] = [
  initCommand,
  newCommand,
  listCommand,
  statusCommand,
  validateCommand,
  migrateCommand,
  uninstallCommand,
];
