import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtemp, rm, readFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { deployToCode } from '../src/deploy-code.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const validSkill = join(__dirname, 'fixtures', 'valid-skill');

// Use a single shared temp directory for all tests, cleaned up once
const baseTemp = await mkdtemp(join(tmpdir(), 'skillpush-test-'));
after(async () => rm(baseTemp, { recursive: true, force: true }));

let counter = 0;
function subDir() {
  return join(baseTemp, `t${counter++}`);
}

describe('deployToCode', () => {
  it('copies skill folder to target directory', async () => {
    const tmp = subDir();
    const result = await deployToCode(validSkill, 'test-skill', { codeDir: tmp });
    assert.equal(result.destPath, join(tmp, 'test-skill'));

    const content = await readFile(join(result.destPath, 'SKILL.md'), 'utf-8');
    assert.ok(content.includes('test-skill'));
  });

  it('dry-run does not create files', async () => {
    const tmp = subDir();
    const result = await deployToCode(validSkill, 'test-skill', { codeDir: tmp, dryRun: true });

    await assert.rejects(() => access(result.destPath), { code: 'ENOENT' });
  });

  it('errors if skill exists without --force', async () => {
    const tmp = subDir();
    await deployToCode(validSkill, 'test-skill', { codeDir: tmp });

    await assert.rejects(
      () => deployToCode(validSkill, 'test-skill', { codeDir: tmp }),
      (err) => err.message.includes('already exists')
    );
  });

  it('overwrites with --force', async () => {
    const tmp = subDir();
    await deployToCode(validSkill, 'test-skill', { codeDir: tmp });
    await deployToCode(validSkill, 'test-skill', { codeDir: tmp, force: true });

    const content = await readFile(join(tmp, 'test-skill', 'SKILL.md'), 'utf-8');
    assert.ok(content.includes('test-skill'));
  });
});
