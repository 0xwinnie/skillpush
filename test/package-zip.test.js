import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtemp, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { execSync } from 'node:child_process';
import { packageZip } from '../src/package-zip.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const validSkill = join(__dirname, 'fixtures', 'valid-skill');

async function makeTempDir(t) {
  const dir = await mkdtemp(join(tmpdir(), 'skillpush-test-'));
  t.after(async () => rm(dir, { recursive: true, force: true }));
  return dir;
}

describe('packageZip', () => {
  it('creates a ZIP file', async (t) => {
    const tmp = await makeTempDir(t);
    const result = await packageZip(validSkill, 'test-skill', { output: tmp });

    assert.equal(result.zipPath, join(tmp, 'test-skill.zip'));
    await access(result.zipPath);

    const listing = execSync(`unzip -l "${result.zipPath}"`, { encoding: 'utf-8' });
    assert.ok(listing.includes('SKILL.md'));
  });

  it('dry-run does not create ZIP', async (t) => {
    const tmp = await makeTempDir(t);
    const result = await packageZip(validSkill, 'test-skill', { output: tmp, dryRun: true });

    await assert.rejects(() => access(result.zipPath), { code: 'ENOENT' });
  });
});
