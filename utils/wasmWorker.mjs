import { readFile } from 'node:fs/promises';
import { WASI } from '@runno/wasi';
import { fetchWASIFS } from '@runno/sandbox';

const assets = new URL('./langs/', import.meta.resolve('@runno/sandbox'));
const limit = 32000;
const clip = value => value.length > limit ? value.slice(0, limit) + '\n[Output truncated]' : value;
const binary = name => readFile(new URL(name + '.wasm', assets));
const library = name => fetchWASIFS(new URL(name + '.tar.gz', assets).href);

async function execute(bytes, args, fs, input = '') {
  let output = '';
  let error = '';
  const stream = new Response(bytes, { headers: { 'Content-Type': 'application/wasm' } });
  const result = await WASI.start(stream, {
    args, fs, env: {},
    stdin(max) {
      if (!input) return null;
      const part = input.slice(0, max);
      input = input.slice(part.length);
      return part;
    },
    stdout(text) { if (output.length <= limit) output = clip(output + text); },
    stderr(text) { if (error.length <= limit) error = clip(error + text); },
  });
  const exception = args[0] === 'quickjs' && /(?:Error:|at <anonymous>|at <eval>)/.test(error);
  return { output, error, exitCode: result.exitCode || (exception ? 1 : 0), fs: result.fs };
}

async function compile(source, cpp, input) {
  const files = { ...await library('clang-fs'), ...source };
  const compiled = await execute(await binary('clang'), [
    'clang', '-cc1', '-triple', 'wasm32-unknown-wasi', '-emit-obj', '-isysroot', '/sys',
    ...(cpp ? ['-internal-isystem', '/sys/include/c++/v1'] : []),
    '-internal-isystem', '/sys/include', '-internal-isystem', '/sys/lib/clang/8.0.1/include',
    '-ferror-limit', '4', '-o', '/program.o', '-x', cpp ? 'c++' : 'c', '/program',
  ], files);
  if (compiled.exitCode) return compiled;
  const linked = await execute(await binary('wasm-ld'), [
    'wasm-ld', '--no-threads', '-z', 'stack-size=1048576', '-L/sys/lib/wasm32-wasi',
    '/sys/lib/wasm32-wasi/crt1.o', '/program.o', '-lc', ...(cpp ? ['-lc++', '-lc++abi'] : []),
    '-o', '/program.wasm',
  ], compiled.fs);
  if (linked.exitCode) return linked;
  return execute(linked.fs['/program.wasm'].content, ['program'], {}, input);
}

async function sqlite(code) {
  const { default: init } = await import('sql.js');
  const SQL = await init();
  const db = new SQL.Database();
  let output = '';
  try {
    for (const statement of db.iterateStatements(code)) {
      const columns = statement.getColumnNames();
      if (columns.length) output += (output ? '\n\n' : '') + columns.join(' | ');
      while (statement.step()) {
        output += '\n' + statement.get().map(value => value ?? 'NULL').join(' | ');
        if (output.length > limit) break;
      }
      if (output.length > limit) break;
    }
    return { output: clip(output), error: '', exitCode: 0 };
  } catch (error) {
    return { output: '', error: clip(error.message), exitCode: 1 };
  } finally {
    db.close();
  }
}

function run({ runtime, code, input }) {
  const now = new Date();
  const timestamps = { access: now, modification: now, change: now };
  const source = { '/program': { path: '/program', content: code, mode: 'string', timestamps } };
  const stdin = input && !input.endsWith('\n') ? input + '\n' : input;
  switch (runtime) {
    case 'sqlite': return sqlite(code);
    case 'clang':
    case 'clangpp': return compile(source, runtime === 'clangpp', stdin);
    case 'quickjs': return interpret('wasmedge_quickjs', ['quickjs'], source, stdin);
    case 'ruby': return interpret('ruby-3.2.0', ['ruby', '-r', '/ruby-3.2.0/.rubyopts.rb'], source, stdin);
    case 'python': return interpret('python-3.11.3', ['python'], source, stdin);
    default: throw new Error('Unsupported runtime');
  }
}

async function interpret(name, args, source, input) {
  const fs = args[0] === 'quickjs' ? source : { ...await library(name), ...source };
  return execute(await binary(name), [...args, '/program'], fs, input);
}

process.once('message', async payload => {
  try {
    const { output, error, exitCode } = await run(payload);
    process.send({ output, error, exitCode });
  } catch (error) {
    if (error instanceof WebAssembly.RuntimeError) {
      process.send({ output: '', error: 'Program stopped unexpectedly.', exitCode: 1 });
    } else {
      process.send({ unavailable: true });
    }
  }
});
