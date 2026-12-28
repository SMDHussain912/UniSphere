const { runCode } = require('../utils/labRunner');
const config = require('../config/env');

jest.setTimeout(20000);

test('QuickJS cannot see the Node environment', async () => {
  const result = await runCode({ language: 'javascript', code: 'console.log(typeof process, typeof require)' }, 'student');
  expect(result.output.trim()).toBe('undefined undefined');
});

test('SQL runs in a fresh database', async () => {
  const result = await runCode({ language: 'sql', code: 'create table test(n); insert into test values(42); select * from test;' }, 'student');
  expect(result.output).toContain('42');
  const second = await runCode({ language: 'sql', code: 'select * from test;' }, 'student');
  expect(second.exitCode).toBe(1);
});

test('a timed-out run releases its slot and concurrent requests are rejected', async () => {
  const original = config.runTimeoutMs;
  try {
    config.runTimeoutMs = 500;
    const first = runCode({ language: 'javascript', code: 'while(true){}' }, 'student');
    await expect(runCode({ language: 'javascript', code: '1' }, 'student')).rejects.toThrow('busy');
    await expect(first).resolves.toMatchObject({ exitCode: 124 });
  } finally {
    config.runTimeoutMs = original;
  }
  await expect(runCode({ language: 'python', code: 'print(input())', input: '42' }, 'student')).resolves.toMatchObject({ output: '42\n' });
});

test('large output is truncated before it leaves the worker', async () => {
  const result = await runCode({ language: 'javascript', code: 'console.log("x".repeat(50000))' }, 'student');
  expect(result.output.length).toBeLessThan(32100);
  expect(result.output).toContain('[Output truncated]');
});

test.each([
  ['ruby', 'puts 42'],
  ['c', '#include <stdio.h>\nint main(void) { puts("42"); return 0; }'],
  ['cpp', '#include <iostream>\nint main() { std::cout << 42; }'],
])('%s runtime executes a complete program', async (language, code) => {
  const result = await runCode({ language, code }, 'student');
  expect(result.exitCode).toBe(0);
  expect(result.output.trim()).toBe('42');
}, 40000);
