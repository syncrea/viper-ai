export type TuiView = 'init' | 'new' | 'list' | 'status';

export interface TuiContext {
  /** Project root the CLI was invoked from. */
  cwd: string;
  /** Argv passed through from the CLI command (positional args). */
  args: string[];
  /** Parsed CLI options forwarded to the wizard. */
  opts: Record<string, unknown>;
  /** stdout/stdin to wire into wolf-tui's render(). */
  stdout: NodeJS.WriteStream;
  stdin: NodeJS.ReadStream;
  stderr: NodeJS.WriteStream;
}

export interface TuiResult {
  /** Process exit code the CLI should propagate. */
  exitCode: number;
  /** Optional human-readable message printed after unmount. */
  message?: string;
}
