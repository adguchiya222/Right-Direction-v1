const { spawn } = require('child_process');
const path = require('path');

// ports can be overridden with MULTI_PORTS env var (comma-separated)
const ports = (process.env.MULTI_PORTS || '3001,3002').split(',').map(p => p.trim()).filter(Boolean);
const procs = [];

ports.forEach(port => {
  const env = Object.assign({}, process.env, { PORT: port, NODE_ENV: process.env.NODE_ENV || 'development' });
  console.log(`Starting Next server on http://localhost:${port}`);
  const p = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env,
    stdio: 'inherit'
  });
  procs.push(p);
});

function stopAll() {
  procs.forEach(p => { try { p.kill(); } catch (e) {} });
  process.exit();
}

process.on('SIGINT', stopAll);
process.on('SIGTERM', stopAll);
process.on('exit', stopAll);
