/**
 * Unified local development launcher:
 * Starts the secure CyberShield Express backend (server/server.js on port 5000)
 * alongside the Vite React development server (proxying /api -> backend).
 */
import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const backendPort = Number(process.env.PORT) || 5000;

function isPortListening(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function main() {
  const children = [];
  const backendAlreadyUp = await isPortListening(backendPort);

  if (backendAlreadyUp) {
    console.log(`[CyberShield Dev] Backend already running on port ${backendPort}; reusing existing server.`);
  } else {
    const serverProc = spawn(process.execPath, [path.join(rootDir, 'server', 'server.js')], {
      cwd: rootDir,
      stdio: 'inherit',
      env: process.env,
    });
    children.push(serverProc);
  }

  const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');
  const viteProc = spawn(process.execPath, [viteBin], {
    cwd: rootDir,
    stdio: 'inherit',
    env: process.env,
  });
  children.push(viteProc);

  const shutdown = (signal = 'SIGTERM') => {
    for (const child of children) {
      if (!child.killed) {
        child.kill(signal);
      }
    }
  };

  process.on('SIGINT', () => {
    shutdown('SIGINT');
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    shutdown('SIGTERM');
    process.exit(0);
  });

  viteProc.on('exit', (code) => {
    shutdown('SIGTERM');
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error('[CyberShield Dev] Failed to launch development servers:', err);
  process.exit(1);
});
