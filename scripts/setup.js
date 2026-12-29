const { spawnSync } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 12)) {
  console.error('UniSphere requires Node 22.12+ or Node 24 LTS. Found ' + process.version);
  process.exit(1);
}
if (!process.argv.includes('--check')) {
  for (const cwd of [root, path.join(root, 'Frontend')]) {
    console.log('Installing locked dependencies in ' + cwd);
    const result = spawnSync(process.execPath, [process.env.npm_execpath, 'ci', '--include=dev', '--bin-links=true'], {
      cwd, stdio: 'inherit',
    });
    if (result.status !== 0) process.exit(result.status || 1);
  }
}
const vite = 'Frontend/node_modules/.bin/vite' + (process.platform === 'win32' ? '.cmd' : '');
const missing = [vite, 'Frontend/node_modules/@fontsource-variable/plus-jakarta-sans/index.css',
  'node_modules/@runno/sandbox/dist/index.js', 'node_modules/sql.js/dist/sql-wasm.wasm']
  .filter(file => !existsSync(path.join(root, file)));
if (missing.length) {
  console.error('Missing dependencies', missing, 'Run npm run setup from the repository root.');
  process.exit(1);
}
console.log('UniSphere dependencies ready. Run npm start and npm run dev --prefix Frontend in separate terminals.');
