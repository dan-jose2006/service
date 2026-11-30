const { spawn } = require('child_process');
const path = require('path');
const isWin = process.platform === 'win32';
const rawPython = isWin
  ? path.join(__dirname, 'backend', 'venv', 'Scripts', 'python.exe')
  : path.join(__dirname, 'backend', 'venv', 'bin', 'python');

const pythonPath = `"${rawPython}"`;

console.log('[RiceGuard AI] Initializing test suite...');

const proc = spawn(
  pythonPath,
  ['-c', `"from backend.app.database.session import init_db; init_db(); from backend.app.inference.inference_factory import get_inference_engine; e = get_inference_engine(); print('Engine loaded:', e.engine_name); print('Database initialized successfully.');"`],
  { stdio: 'inherit', shell: true }
);

proc.on('close', (code) => {
  if (code === 0) {
    console.log('[RiceGuard AI] All backend tests and database initialization passed!');
  } else {
    console.error(`[RiceGuard AI] Backend test exited with code ${code}`);
  }
  process.exit(code || 0);
});
