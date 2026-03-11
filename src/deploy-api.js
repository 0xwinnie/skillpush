import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { shouldIgnore, spin, success } from './utils.js';

const API_BASE = 'https://api.anthropic.com';

/**
 * Deploy a skill to the Claude API.
 * @param {string} skillPath - path to the skill folder
 * @param {string} skillName - the skill name
 * @param {string} displayTitle - human-readable title for the API
 * @param {object} [options]
 * @param {string} [options.apiKey] - Anthropic API key
 * @param {boolean} [options.dryRun] - if true, don't actually upload
 * @returns {Promise<{ response: object | null }>}
 */
export async function deployToApi(skillPath, skillName, displayTitle, options = {}) {
  const apiKey = options.apiKey || process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error('API key required for API deployment. Use --api-key or set ANTHROPIC_API_KEY.');
  }

  if (options.dryRun) {
    success(`[dry-run] Would upload skill "${displayTitle}" to Claude API`);
    return { response: null };
  }

  const spinner = spin(`Uploading "${displayTitle}" to Claude API`);

  try {
    const files = await collectFiles(skillPath, '');
    const formData = new FormData();
    formData.append('display_title', displayTitle);

    for (const { relativePath, content } of files) {
      const blob = new Blob([content]);
      formData.append('files[]', blob, relativePath);
    }

    const res = await fetch(`${API_BASE}/v1/skills`, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'skills-2025-10-02',
      },
      body: formData,
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`API returned ${res.status}: ${body}`);
    }

    const response = await res.json();
    spinner.succeed(`Uploaded to Claude API: ${displayTitle}`);
    return { response };
  } catch (err) {
    spinner.fail(`Failed to upload to Claude API`);
    throw err;
  }
}

/**
 * Recursively collect all files in a directory, returning their relative paths and contents.
 * @param {string} dirPath
 * @param {string} prefix
 * @returns {Promise<Array<{ relativePath: string, content: Buffer }>>}
 */
async function collectFiles(dirPath, prefix) {
  const results = [];
  const entries = await readdir(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    if (shouldIgnore(entry.name)) continue;

    const fullPath = join(dirPath, entry.name);
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      results.push(...await collectFiles(fullPath, relativePath));
    } else {
      const content = await readFile(fullPath);
      results.push({ relativePath, content });
    }
  }

  return results;
}
