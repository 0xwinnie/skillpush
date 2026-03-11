#!/usr/bin/env node

import { Command } from 'commander';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deploy } from '../src/index.js';
import { validateSkill } from '../src/validate.js';
import { packageZip } from '../src/package-zip.js';
import { defaultSkillsDir, success, warn, error } from '../src/utils.js';
import { readdir } from 'node:fs/promises';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf-8'));

const program = new Command();

program
  .name('skillpush')
  .description('Deploy Claude Skills to all platforms with one command')
  .version(pkg.version);

// deploy command
program
  .command('deploy <skill-path>')
  .description('Deploy a skill folder to all platforms')
  .option('--targets <list>', 'comma-separated targets: code, api, zip')
  .option('--api-key <key>', 'Anthropic API key')
  .option('--code-dir <path>', 'custom Claude Code skills directory')
  .option('--output <path>', 'ZIP output directory')
  .option('--dry-run', 'show what would happen without making changes')
  .option('--force', 'overwrite existing skill without confirmation')
  .action(async (skillPath, opts) => {
    const result = await deploy(skillPath, opts);
    process.exit(result.success ? 0 : 2);
  });

// validate command
program
  .command('validate <skill-path>')
  .description('Check if a skill folder is valid')
  .action(async (skillPath) => {
    const result = await validateSkill(resolve(skillPath));

    for (const w of result.warnings) {
      warn(w);
    }

    if (result.valid) {
      success(`Skill "${result.frontmatter.name}" is valid`);
      process.exit(0);
    } else {
      for (const e of result.errors) {
        error(e);
      }
      process.exit(1);
    }
  });

// package command
program
  .command('package <skill-path>')
  .description('Create a ZIP file for manual claude.ai upload')
  .option('--output <path>', 'output directory', process.cwd())
  .action(async (skillPath, opts) => {
    const resolvedPath = resolve(skillPath);
    const validation = await validateSkill(resolvedPath);

    if (!validation.valid) {
      for (const e of validation.errors) {
        error(e);
      }
      process.exit(1);
    }

    await packageZip(resolvedPath, validation.frontmatter.name, { output: opts.output });
    process.exit(0);
  });

// list command
program
  .command('list')
  .description('List skills installed in Claude Code')
  .option('--code-dir <path>', 'custom Claude Code skills directory')
  .action(async (opts) => {
    const skillsDir = opts.codeDir || defaultSkillsDir();

    try {
      const entries = await readdir(skillsDir, { withFileTypes: true });
      const dirs = entries.filter((e) => e.isDirectory());

      if (dirs.length === 0) {
        console.log('No skills installed.');
        return;
      }

      console.log(`Skills in ${skillsDir}:\n`);
      for (const dir of dirs) {
        console.log(`  - ${dir.name}`);
      }
    } catch (err) {
      if (err.code === 'ENOENT') {
        console.log('No skills directory found. No skills installed yet.');
      } else {
        throw err;
      }
    }
  });

program.parse();
