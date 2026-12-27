import { build, context } from 'esbuild';
import fg from 'fast-glob';
import { LogLevel } from 'esbuild';

async function main() {
  const entryPoints = await fg('app/src/**/interface/handlers/*Handler.ts');
  const isWatchMode = process.argv.includes('--watch');
  console.log(`isWatchMode: ${isWatchMode}`);

  if (!entryPoints || entryPoints.length === 0) {
    console.log('No lambda handler TypeScript files found in app/.');
    process.exit(0);
  }

  const buildOptions = {
    entryPoints,
    bundle: true,
    platform: 'node' as const,
    target: 'node24',
    outbase: 'app/src',
    outdir: 'app/.bin',
    sourcemap: isWatchMode,
    logLevel: 'info' as LogLevel,
  };

  try {
    if (isWatchMode) {
      const ctx = await context(buildOptions);
      await ctx.watch();
    } else {
      await build({ ...buildOptions, external: ['@aws-sdk'], minify: false });
      console.log('✅ TypeScript build successful');
    }
  } catch (error) {
    console.log(entryPoints);
    console.error('❌ TypeScript build failed:', error);
    process.exit(1);
  }
}

main();
