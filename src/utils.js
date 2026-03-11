import chalk from 'chalk';
import ora from 'ora';
import { homedir } from 'node:os';
import { join } from 'node:path';

/**
 * Default Claude Code skills directory.
 * @returns {string}
 */
export function defaultSkillsDir() {
  return join(homedir(), '.claude', 'skills');
}

/**
 * Log a success message.
 * @param {string} msg
 */
export function success(msg) {
  console.log(chalk.green('✔ ') + msg);
}

/**
 * Log a warning message.
 * @param {string} msg
 */
export function warn(msg) {
  console.log(chalk.yellow('⚠ ') + msg);
}

/**
 * Log an error message.
 * @param {string} msg
 */
export function error(msg) {
  console.error(chalk.red('✖ ') + msg);
}

/**
 * Create and start a spinner.
 * Automatically disabled when NODE_TEST_CONTEXT is set (running under node --test).
 * @param {string} text
 * @returns {import('ora').Ora}
 */
export function spin(text) {
  const isTesting = !!process.env.NODE_TEST_CONTEXT;
  return ora({ text, isEnabled: !isTesting, isSilent: isTesting }).start();
}

/**
 * Patterns to skip when copying/packaging skill folders.
 */
export const IGNORE_PATTERNS = [
  'node_modules',
  '.git',
  '.DS_Store',
  '.env',
  '*.zip',
];

/**
 * Check if a filename should be ignored based on IGNORE_PATTERNS.
 * @param {string} name - file or directory basename
 * @returns {boolean}
 */
export function shouldIgnore(name) {
  return IGNORE_PATTERNS.some((pattern) => {
    if (pattern.startsWith('*')) {
      return name.endsWith(pattern.slice(1));
    }
    return name === pattern;
  });
}
