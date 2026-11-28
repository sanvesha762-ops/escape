const { spawn } = require('child_process');
const http = require('http');

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const processes = [];
let stopping = false;

function getText(url) {
  return new Promise((resolve) => {
    const request = http.get(url, { timeout: 900 }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, body }));
    });
    request.on('timeout', () => request.destroy());
    request.on('error', () => resolve(null));
  });
}

async function findRunningVite() {
  for (const port of [5173, 5174, 5175, 5176, 5177, 5178, 5179, 5180]) {
    const result = await getText(`http://127.0.0.1:${port}/@vite/client`);
    if (result?.status === 200 && result.body.includes('createHotContext')) {
      return `http://localhost:${port}`;
    }
  }
  return null;
}

async function isApiRunning() {
  const result = await getText('http://127.0.0.1:5001/api/health');
  if (result?.status !== 200) return false;
  try {
    return JSON.parse(result.body).service === 'escape-api';
  } catch (_) {
    return false;
  }
}

function stopAll() {
  if (stopping) return;
  stopping = true;
  for (const child of processes) {
    if (!child.killed) child.kill('SIGINT');
  }
}

async function start() {
  const runningVite = await findRunningVite();
  if (runningVite) {
    console.log(`Using the frontend that is already running at ${runningVite}`);
  } else {
    processes.push(spawn(npm, ['--prefix', 'frontend', 'run', 'dev'], { stdio: 'inherit' }));
  }

  if (await isApiRunning()) {
    console.log('Using the backend that is already running at http://localhost:5001');
  } else {
    processes.push(spawn(npm, ['--prefix', 'backend', 'run', 'dev'], { stdio: 'inherit' }));
  }

  process.on('SIGINT', stopAll);
  process.on('SIGTERM', stopAll);
  for (const child of processes) {
    child.on('exit', (code) => {
      if (!stopping && code) {
        console.error(`A development server stopped with exit code ${code}.`);
        stopAll();
        process.exitCode = code;
      }
    });
  }
}

start().catch((error) => {
  console.error('Could not start ESCAPE development servers:', error.message);
  stopAll();
  process.exitCode = 1;
});
