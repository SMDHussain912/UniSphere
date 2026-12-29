const http = require('node:http');
const execute = require('./executeWasm');
const config = require('../config/env');
const AppError = require('./AppError');

const runtimes = Object.freeze({
  javascript: 'quickjs', python: 'python', sql: 'sqlite', c: 'clang', cpp: 'clangpp', ruby: 'ruby',
});
const active = new Set();

function remoteRun(socketPath, payload, signal) {
  return new Promise((resolve, reject) => {
    const unavailable = () => reject(new AppError('Execution service unavailable.', 503));
    const request = http.request({ socketPath, path: '/run', method: 'POST', signal,
      headers: { 'Content-Type': 'application/json' } }, res => {
      let text = '';
      res.setEncoding('utf8');
      res.on('error', unavailable);
      res.on('data', data => {
        text += data;
        if (text.length > 500000) res.destroy(new Error('Runner response too large'));
      });
      res.on('end', () => {
        if (res.statusCode === 429) return reject(new AppError('Runner busy. Try again shortly.', 429));
        if (res.statusCode !== 200) return unavailable();
        try {
          const result = JSON.parse(text);
          if (!Number.isInteger(result.exitCode) || typeof result.output !== 'string' || typeof result.error !== 'string') return unavailable();
          resolve(result);
        } catch { unavailable(); }
      });
    });
    request.on('error', unavailable);
    request.setTimeout(Math.max(config.compiledRunTimeoutMs, config.runTimeoutMs) + 3000, () => request.destroy());
    request.end(JSON.stringify(payload));
  });
}

async function runCode({ language, code, input = '' }, userId, signal) {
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
    const payload = { runtime: runtimes[language], code, input };
    if (process.env.LAB_SOCKET) return await remoteRun(process.env.LAB_SOCKET, payload, signal);
    if (config.nodeEnv === 'production') throw new AppError('Configure LAB_SOCKET to enable execution.', 503);
    return await execute(payload, config, signal);
  } finally {
    active.delete(key);
  }
}

module.exports = { runCode, runtimes };
