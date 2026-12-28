const { fork } = require('node:child_process');
const path = require('node:path');
const config = require('../config/env');
const AppError = require('./AppError');

const runtimes = Object.freeze({
  javascript: 'quickjs', python: 'python', sql: 'sqlite', c: 'clang', cpp: 'clangpp', ruby: 'ruby',
});
const active = new Set();

function execute(payload) {
  return new Promise((resolve, reject) => {
    const worker = fork(path.join(__dirname, 'wasmWorker.mjs'), [], {
      env: {},
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
      execArgv: [
        `--max-old-space-size=${config.labMemoryLimitMb}`,
        `--wasm-max-mem-pages=${config.labMemoryLimitMb * 16}`,
      ],
    });
    let result;
    const compiling = ['clang', 'clangpp'].includes(payload.runtime);
    const timer = setTimeout(() => {
      result = { output: '', error: 'Time limit exceeded.', exitCode: 124 };
      worker.kill('SIGKILL');
    }, compiling ? config.compiledRunTimeoutMs : config.runTimeoutMs);
    worker.once('message', message => {
      result ??= message;
      clearTimeout(timer);
      worker.kill('SIGKILL');
    });
    worker.once('error', () => worker.kill('SIGKILL'));
    worker.once('close', () => {
      clearTimeout(timer);
      if (!result || result.unavailable) reject(new AppError('Execution unavailable or resource limit reached.', 503));
      else resolve(result);
    });
    worker.send(payload);
  });
}

async function runCode({ language, code, input = '' }, userId) {
  if (!config.labEnabled) throw new AppError('Code execution is disabled.', 503);
  if (!Object.hasOwn(runtimes, language)) throw new AppError('Unsupported language', 400);
  if (typeof code !== 'string' || !code || code.length > 50000 || typeof input !== 'string' || input.length > 10000) {
    throw new AppError('Invalid program or input size.', 400);
  }
  const key = String(userId);
  if (active.has(key) || active.size >= config.runConcurrency) {
    throw new AppError('Runner busy. Try again shortly.', 429);
  }
  active.add(key);
  try {
    return await execute({ runtime: runtimes[language], code, input });
  } finally {
    active.delete(key);
  }
}

module.exports = { runCode, runtimes };
