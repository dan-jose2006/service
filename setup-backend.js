const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const isWin = process.platform === 'win32';
const venvDir = path.join(__dirname, 'backend', 'venv');
const pipPath = isWin
  ? path.join(venvDir, 'Scripts', 'pip.exe')
  : path.join(venvDir, 'bin', 'pip');
const pythonPath = isWin
  ? path.join(venvDir, 'Scripts', 'python.exe')
  : path.join(venvDir, 'bin', 'python');

console.log('[RiceGuard AI] Checking Python virtual environment...');

if (!fs.existsSync(pythonPath)) {
  console.log('[RiceGuard AI] Creating virtual environment at:', venvDir);
  const venvRes = spawnSync('python', ['-m', 'venv', venvDir], { stdio: 'inherit' });
  if (venvRes.status !== 0) {
    console.error('[RiceGuard AI] Failed to create virtual environment.');
    process.exit(1);
  }
}

console.log('[RiceGuard AI] Installing backend requirements...');
const reqPath = path.join(__dirname, 'backend', 'requirements.txt');
const pipRes = spawnSync(pipPath, ['install', '-r', reqPath], { stdio: 'inherit' });

if (pipRes.status === 0) {
  console.log('[RiceGuard AI] Python backend setup complete!');
} else {
  console.error('[RiceGuard AI] pip install encountered an error.');
  process.exit(pipRes.status || 1);
}

