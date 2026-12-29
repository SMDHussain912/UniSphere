// Standalone service. Intentionally never load application config or .env.
const express = require('express');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');
const execute = require('../utils/executeWasm');
const path = process.env.LAB_SOCKET;
if (!path?.startsWith('/')) throw new Error('Set LAB_SOCKET to an absolute Unix socket path.');
const app = express();
const runtimes = new Set(['quickjs','python','sqlite','clang','clangpp','ruby']);
const config = {
  runTimeoutMs: Number(process.env.RUN_TIMEOUT_MS) || 10000,
  compiledRunTimeoutMs: Number(process.env.COMPILED_RUN_TIMEOUT_MS) || 30000,
  labMemoryLimitMb: Number(process.env.LAB_MEMORY_LIMIT_MB) || 256,
};
const concurrency = Number(process.env.RUN_CONCURRENCY) || 2;
let active = 0;
app.disable('x-powered-by');
app.use(express.json({ limit: '400kb' }));
app.post('/run', async (req, res) => {
  const { runtime, code, input } = req.body || {};
  if (!runtimes.has(runtime) || typeof code !== 'string' || !code.length || code.length > 50000 ||
      typeof input !== 'string' || input.length > 10000) return res.sendStatus(400);
  if (active >= concurrency) return res.sendStatus(429);
  const controller = new AbortController();
  const started = Date.now();
  const id = randomUUID();
  res.once('close', () => controller.abort());
  active++;
  let exitCode = null;
  try {
    const result = await execute({ runtime, code, input }, config, controller.signal);
    exitCode = result.exitCode;
    res.json(result);
  } catch {
    if (!res.destroyed) res.sendStatus(503);
  } finally {
    active--;
    console.info(JSON.stringify({ id, runtime, active, exitCode, elapsedMs: Date.now() - started }));
  }
});
app.use((err, req, res, next) => res.sendStatus(400));
process.umask(0o007);
const server = app.listen(path, () => fs.chmodSync(path, 0o660));
process.once('SIGTERM', () => server.close());
