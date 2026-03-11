import { resolve } from 'node:path';
import { validateSkill } from './validate.js';
import { deployToCode } from './deploy-code.js';
import { deployToApi } from './deploy-api.js';
import { packageZip } from './package-zip.js';
import { success, warn, error } from './utils.js';

const ALL_TARGETS = ['code', 'api', 'zip'];

/**
 * Deploy a skill to the specified targets.
 * @param {string} skillPath - path to the skill folder
 * @param {object} options
 * @param {string} [options.targets] - comma-separated targets (default: all)
 * @param {string} [options.apiKey] - Anthropic API key
 * @param {string} [options.codeDir] - custom Claude Code skills dir
 * @param {string} [options.output] - ZIP output directory
 * @param {boolean} [options.dryRun] - show what would happen
 * @param {boolean} [options.force] - overwrite existing skill
 * @returns {Promise<{ success: boolean }>}
 */
export async function deploy(skillPath, options = {}) {
  const resolvedPath = resolve(skillPath);
  const targets = options.targets
    ? options.targets.split(',').map((t) => t.trim())
    : ALL_TARGETS;

  // Validate unknown targets
  for (const t of targets) {
    if (!ALL_TARGETS.includes(t)) {
      error(`Unknown target: "${t}". Valid targets: ${ALL_TARGETS.join(', ')}`);
      return { success: false };
    }
  }

  // Step 1: Validate
  const validation = await validateSkill(resolvedPath);

  for (const w of validation.warnings) {
    warn(w);
  }

  if (!validation.valid) {
    for (const e of validation.errors) {
      error(e);
    }
    return { success: false };
  }

  const skillName = validation.frontmatter.name;
  const displayTitle = validation.frontmatter.description;
  let failed = false;

  // Step 2: Deploy to each target
  if (targets.includes('code')) {
    try {
      await deployToCode(resolvedPath, skillName, {
        codeDir: options.codeDir,
        dryRun: options.dryRun,
        force: options.force,
      });
    } catch (err) {
      error(`Code deploy failed: ${err.message}`);
      failed = true;
    }
  }

  if (targets.includes('api')) {
    const apiKey = options.apiKey || process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      warn('No API key provided — skipping API deployment. Set ANTHROPIC_API_KEY or use --api-key.');
    } else {
      try {
        await deployToApi(resolvedPath, skillName, displayTitle, {
          apiKey,
          dryRun: options.dryRun,
        });
      } catch (err) {
        error(`API deploy failed: ${err.message}`);
        failed = true;
      }
    }
  }

  if (targets.includes('zip')) {
    try {
      const { zipPath } = await packageZip(resolvedPath, skillName, {
        output: options.output,
        dryRun: options.dryRun,
      });

      // On macOS/Linux, offer to open the upload page
      if (!options.dryRun && process.platform !== 'win32') {
        const { exec } = await import('node:child_process');
        exec('open https://claude.ai/settings/skills', () => {});
      }
    } catch (err) {
      error(`ZIP packaging failed: ${err.message}`);
      failed = true;
    }
  }

  if (!failed) {
    success('All deployments completed successfully!');
  }

  return { success: !failed };
}
