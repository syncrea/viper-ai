import { buildProgram } from './commander';

async function main(): Promise<void> {
  const program = buildProgram();
  await program.parseAsync(process.argv);
}

main().catch((err: unknown) => {
  if (process.env.VIPER_DEBUG === '1' && err instanceof Error) {
    process.stderr.write(`viper: ${err.stack ?? err.message}\n`);
  } else {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`viper: ${message}\n`);
  }
  process.exit(1);
});
