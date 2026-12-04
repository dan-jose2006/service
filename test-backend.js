const { spawnSync } = require('child_process');
const path = require('path');
const isWin = process.platform === 'win32';
const rawPython = isWin
  ? path.join(__dirname, 'backend', 'venv', 'Scripts', 'python.exe')
  : path.join(__dirname, 'backend', 'venv', 'bin', 'python');

const pythonPath = `"${rawPython}"`;

console.log('[RiceGuard AI] Initializing engine & database check...');

const initRes = spawnSync(
  pythonPath,
  [
    '-c',
    `"from backend.app.database.session import init_db; init_db(); from backend.app.inference.inference_factory import get_inference_engine; e = get_inference_engine(); print('Engine loaded:', e.engine_name); print('Classes:', len(getattr(e, 'classes', []))); print('Database initialized successfully.');"`,
  ],
  { stdio: 'inherit', shell: true }
);

if (initRes.status !== 0) {
  console.error(`[RiceGuard AI] Initialization check exited with code ${initRes.status}`);
  process.exit(initRes.status || 1);
}

console.log('[RiceGuard AI] Running pytest backend test suite...');
const pytestRes = spawnSync(
  pythonPath,
  ['-m', 'pytest', 'backend/tests/', '-v'],
  { stdio: 'inherit', shell: true }
);

if (pytestRes.status === 0) {
  console.log('[RiceGuard AI] All backend tests and database initialization passed!');
} else {
  console.error(`[RiceGuard AI] Pytest backend suite exited with code ${pytestRes.status}`);
}
process.exit(pytestRes.status || 0);
