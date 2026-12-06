import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const PIPELINE_SCRIPT = fileURLToPath(new URL('../run_sheet_qc_pipeline.sh', import.meta.url));

const EXPECTED_CALLS = [
  ['scripts/audit_sheet_snapshot.mjs'],
  ['scripts/audit_new_inprogress_qc.mjs', '--json'],
  ['scripts/check_duplicates.mjs'],
  ['scripts/qc_before_publish.mjs', '--self-test'],
];

const NODE_STUB = [
  '#!/bin/bash',
  'set -euo pipefail',
  "printf '%s\\0' \"$#\" >> \"$NODE_STUB_LOG\"",
  'for arg in \"$@\"; do',
  "  printf '%s\\0' \"$arg\" >> \"$NODE_STUB_LOG\"",
  'done',
  'call_number=0',
  'if [[ -f \"$NODE_STUB_COUNT\" ]]; then',
  '  IFS= read -r call_number < \"$NODE_STUB_COUNT\"',
  'fi',
  'call_number=$((call_number + 1))',
  "printf '%s\\n' \"$call_number\" > \"$NODE_STUB_COUNT\"",
  'if [[ \"$call_number\" == \"$NODE_STUB_FAIL_AT\" ]]; then',
  '  exit \"$NODE_STUB_EXIT_CODE\"',
  'fi',
  '',
].join('\n');

async function createHarness(t, { failAt = 0, exitCode = 37 } = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'sheet-qc-pipeline-'));
  const binDir = path.join(root, 'bin');
  const cwd = path.join(root, 'cwd');
  const logPath = path.join(root, 'node-calls.bin');
  const countPath = path.join(root, 'node-call-count');

  await Promise.all([
    mkdir(binDir, { recursive: true }),
    mkdir(cwd, { recursive: true }),
  ]);
  await writeFile(path.join(binDir, 'node'), NODE_STUB, { mode: 0o700 });
  t.after(() => rm(root, { recursive: true, force: true }));

  return {
    cwd,
    logPath,
    run(args = []) {
      return spawnSync('/bin/bash', [PIPELINE_SCRIPT, ...args], {
        cwd,
        encoding: 'utf8',
        env: {
          PATH: binDir,
          NODE_STUB_LOG: logPath,
          NODE_STUB_COUNT: countPath,
          NODE_STUB_FAIL_AT: String(failAt),
          NODE_STUB_EXIT_CODE: String(exitCode),
        },
      });
    },
  };
}

async function readRecordedCalls(logPath) {
  let raw;
  try {
    raw = await readFile(logPath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  const fields = raw.split('\0');
  const calls = [];
  let index = 0;
  while (index < fields.length - 1) {
    const argCount = Number(fields[index++]);
    assert.ok(Number.isInteger(argCount) && argCount >= 0, 'stub record has an argument count');
    calls.push(fields.slice(index, index + argCount));
    index += argCount;
  }
  return calls;
}

function assertStarted(result) {
  assert.notEqual(result.status, null, 'shell process completed');
  if (result.error) {
    assert.equal(result.error.code, 'EPERM', 'only accept the sandbox wait error when a completion status exists');
    assert.ok(result.stdout.includes('[qc-pipeline]'), 'shell output confirms the wrapper ran');
  }
}

test('normal invocation orders checks, consumes labels, forwards other args, and leaves its cwd untouched', async (t) => {
  const harness = await createHarness(t);
  const result = harness.run([
    '--focus', 'mixed',
    '--proposer', 'stub',
    '--synthetic-label', 'value with spaces',
  ]);

  assertStarted(result);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /focus=mixed proposer=stub/);
  assert.match(result.stdout, /\[qc-pipeline\] OK/);

  const calls = await readRecordedCalls(harness.logPath);
  assert.deepEqual(calls, [
    [...EXPECTED_CALLS[0], '--synthetic-label', 'value with spaces'],
    ...EXPECTED_CALLS.slice(1),
  ]);
  assert.ok(calls.every((args) => !args.some((arg) => arg === '--apply' || arg === '--apply=1')));
  assert.deepEqual(await readdir(harness.cwd), [], 'wrapper creates no files in its working directory');
});

test('pass-through apply is routed only to preflight; the stub prevents the write', async (t) => {
  const harness = await createHarness(t);
  const result = harness.run(['--apply']);

  assertStarted(result);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(await readRecordedCalls(harness.logPath), [
    [...EXPECTED_CALLS[0], '--apply'],
    ...EXPECTED_CALLS.slice(1),
  ]);
  assert.deepEqual(await readdir(harness.cwd), [], 'the isolated invocation produces no files');
});

test('a failed check returns its status and prevents later checks from running', async (t) => {
  for (let failAt = 1; failAt <= EXPECTED_CALLS.length; failAt += 1) {
    await t.test('check ' + failAt, async (subtest) => {
      const harness = await createHarness(subtest, { failAt, exitCode: 29 });
      const result = harness.run();

      assertStarted(result);
      assert.equal(result.status, 29, result.stderr);
      assert.deepEqual(await readRecordedCalls(harness.logPath), EXPECTED_CALLS.slice(0, failAt));
      assert.doesNotMatch(result.stdout, /\[qc-pipeline\] OK/);
      assert.deepEqual(await readdir(harness.cwd), [], 'failed invocation produces no files');
    });
  }
});
