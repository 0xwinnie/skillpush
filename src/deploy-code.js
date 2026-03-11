import { mkdir, cp, readdir, access, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { defaultSkillsDir, shouldIgnore, spin, success } from './utils.js';

/**
 * Deploy a skill folder to Claude Code's skills directory.
 * @param {string} skillPath - path to the skill folder
 * @param {string} skillName - the skill name (used as folder name)
 * @param {object} [options]
 * @param {string} [options.codeDir] - custom skills directory
 * @param {boolean} [options.dryRun] - if true, don't actually copy
 * @param {boolean} [options.force] - overwrite without confirmation
 * @returns {Promise<{ destPath: string }>}
 */
export async function deployToCode(skillPath, skillName, options = {}) {
  const skillsDir = options.codeDir || defaultSkillsDir();
  const destPath = join(skillsDir, skillName);

  if (options.dryRun) {
    success(`[dry-run] Would copy skill to ${destPath}`);
    return { destPath };
  }

  // Ensure skills directory exists
  await mkdir(skillsDir, { recursive: true });

  // Check if destination already exists
  try {
    await access(destPath);
    if (!options.force) {
      throw new Error(`Skill "${skillName}" already exists at ${destPath}. Use --force to overwrite.`);
    }
    await rm(destPath, { recursive: true });
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  const spinner = spin(`Copying skill to ${destPath}`);

  // Copy with filtering
  await copyFiltered(skillPath, destPath);

  spinner.succeed(`Deployed to Claude Code: ${destPath}`);
  return { destPath };
}

/**
 * Copy a directory, skipping ignored files/folders.
 * @param {string} src
 * @param {string} dest
 */
async function copyFiltered(src, dest) {
  await mkdir(dest, { recursive: true });
  const entries = await readdir(src, { withFileTypes: true });

  for (const entry of entries) {
    if (shouldIgnore(entry.name)) continue;

    const srcPath = join(src, entry.name);
    const destPath = join(dest, entry.name);

    if (entry.isDirectory()) {
      await copyFiltered(srcPath, destPath);
    } else {
      await cp(srcPath, destPath);
    }
  }
}
