import { readFile, access } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Parse YAML frontmatter from a SKILL.md string.
 * Supports simple key: value pairs (no nested YAML).
 * @param {string} content
 * @returns {{ frontmatter: Record<string, string> | null, body: string }}
 */
export function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    return { frontmatter: null, body: content };
  }

  const frontmatter = {};
  for (const line of match[1].split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf(':');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim();
    frontmatter[key] = value;
  }

  const body = content.slice(match[0].length).trim();
  return { frontmatter, body };
}

/** Regex for a valid skill name slug. */
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Patterns that look like secrets. */
const SECRET_PATTERNS = [
  /sk-ant-[a-zA-Z0-9]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /(?:password|secret|token|api[_-]?key)\s*[:=]\s*['"][^'"]{8,}['"]/i,
];

/**
 * Validate a skill folder and return any errors/warnings.
 * @param {string} skillPath - absolute or relative path to the skill folder
 * @returns {Promise<{ valid: boolean, errors: string[], warnings: string[], frontmatter: Record<string, string> | null }>}
 */
export async function validateSkill(skillPath) {
  const errors = [];
  const warnings = [];

  const skillMdPath = join(skillPath, 'SKILL.md');

  // Check SKILL.md exists
  try {
    await access(skillMdPath);
  } catch {
    return { valid: false, errors: ['SKILL.md not found in skill folder'], warnings, frontmatter: null };
  }

  const content = await readFile(skillMdPath, 'utf-8');
  const { frontmatter, body } = parseFrontmatter(content);

  if (!frontmatter) {
    errors.push('SKILL.md is missing YAML frontmatter (must start with --- markers)');
    return { valid: false, errors, warnings, frontmatter: null };
  }

  // Validate name
  if (!frontmatter.name) {
    errors.push('Missing required field: name');
  } else if (!SLUG_RE.test(frontmatter.name)) {
    errors.push(`Invalid name "${frontmatter.name}" — must be lowercase alphanumeric with hyphens (e.g. "my-skill")`);
  }

  // Validate description
  if (!frontmatter.description) {
    errors.push('Missing required field: description');
  } else {
    if (frontmatter.description.length > 200) {
      errors.push(`Description too long (${frontmatter.description.length} chars, max 200)`);
    } else if (frontmatter.description.length > 130) {
      warnings.push(`Description is ${frontmatter.description.length} chars — may be truncated in large skill collections (recommended: under 130)`);
    }
  }

  // Check for secrets
  const fullContent = content;
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(fullContent)) {
      errors.push('Possible sensitive data detected (API key or password pattern)');
      break;
    }
  }

  return { valid: errors.length === 0, errors, warnings, frontmatter };
}
