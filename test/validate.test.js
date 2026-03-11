import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSkill, parseFrontmatter } from '../src/validate.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixtures = join(__dirname, 'fixtures');

describe('parseFrontmatter', () => {
  it('parses valid frontmatter', () => {
    const content = '---\nname: my-skill\ndescription: A great skill\n---\n\n# Body';
    const result = parseFrontmatter(content);
    assert.deepEqual(result.frontmatter, { name: 'my-skill', description: 'A great skill' });
    assert.equal(result.body, '# Body');
  });

  it('returns null frontmatter when markers are missing', () => {
    const result = parseFrontmatter('# Just markdown');
    assert.equal(result.frontmatter, null);
    assert.equal(result.body, '# Just markdown');
  });

  it('handles empty frontmatter', () => {
    const result = parseFrontmatter('---\n\n---\n\nBody');
    assert.deepEqual(result.frontmatter, {});
    assert.equal(result.body, 'Body');
  });
});

describe('validateSkill', () => {
  it('validates a correct skill folder', async () => {
    const result = await validateSkill(join(fixtures, 'valid-skill'));
    assert.equal(result.valid, true);
    assert.equal(result.errors.length, 0);
    assert.equal(result.frontmatter.name, 'test-skill');
  });

  it('rejects a skill missing description', async () => {
    const result = await validateSkill(join(fixtures, 'invalid-skill'));
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('description')));
  });

  it('rejects a non-existent folder', async () => {
    const result = await validateSkill(join(fixtures, 'does-not-exist'));
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('SKILL.md not found')));
  });

  it('rejects invalid name slug', async () => {
    const result = await validateSkill(join(fixtures, 'bad-name-skill'));
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('Invalid name')));
  });

  it('warns about long descriptions', async () => {
    const result = await validateSkill(join(fixtures, 'long-desc-skill'));
    assert.equal(result.valid, true);
    assert.ok(result.warnings.some((w) => w.includes('truncated')));
  });

  it('detects sensitive data', async () => {
    const result = await validateSkill(join(fixtures, 'secret-skill'));
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('sensitive data')));
  });
});
