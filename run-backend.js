const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const isWin = process.platform === 'win32';
const rawPython = isWin
  ? path.join(__dirname, 'backend', 'venv', 'Scripts', 'python.exe')
  : path.join(__dirname, 'backend', 'venv', 'bin', 'python');

let pythonExec = fs.existsSync(rawPython) ? `"${rawPython}"` : 'python';

console.log(`[RiceGuard AI] Launching FastAPI backend using: ${pythonExec}`);

const env = { ...process.env, PYTHONPATH: __dirname };

function startBackend() {
  const proc = spawn(
    pythonExec,
    ['-m', 'uvicorn', 'backend.app.main:app', '--host', '0.0.0.0', '--port', '8000'],
    { stdio: 'inherit', shell: true, env }
  );

  proc.on('close', (code) => {
    console.log(`[RiceGuard AI] Backend process exited with code ${code}`);
    if (code !== 0 && code !== null) {
      console.log('[RiceGuard AI] Restarting backend in 2 seconds...');
      setTimeout(startBackend, 2000);
    }
  });

  return proc;
}

startBackend();
