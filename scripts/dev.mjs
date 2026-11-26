import { spawn } from 'node:child_process';
import { nextDevArguments } from './dev-arguments.mjs';

// Managed preview injects Vite-style host/strictPort flags; the app itself is Next.js.
const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', ...nextDevArguments(process.argv.slice(2))], { stdio: 'inherit', env: process.env });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', code => process.exit(code ?? 0));
