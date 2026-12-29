const { fork } = require('node:child_process');
const path = require('node:path');
const AppError = require('./AppError');

function execute(payload, config, signal) {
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
    const cancel = () => worker.kill('SIGKILL');
    signal?.addEventListener('abort', cancel, { once: true });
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
      signal?.removeEventListener('abort', cancel);
      clearTimeout(timer);
      if (!result || result.unavailable) reject(new AppError('Execution unavailable or resource limit reached.', 503));
      else resolve(result);
    });
    worker.send(payload);
  });
}

module.exports = execute;
