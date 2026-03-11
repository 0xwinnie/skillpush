import { createWriteStream, readdirSync } from 'node:fs';
import { join } from 'node:path';
import archiver from 'archiver';
import { shouldIgnore, spin, success } from './utils.js';

/**
 * Package a skill folder into a ZIP file.
 * @param {string} skillPath - path to the skill folder
 * @param {string} skillName - skill name (used for ZIP filename)
 * @param {object} [options]
 * @param {string} [options.output] - output directory (default: cwd)
 * @param {boolean} [options.dryRun] - if true, don't actually create ZIP
 * @returns {Promise<{ zipPath: string }>}
 */
export async function packageZip(skillPath, skillName, options = {}) {
  const outputDir = options.output || process.cwd();
  const zipPath = join(outputDir, `${skillName}.zip`);

  if (options.dryRun) {
    success(`[dry-run] Would create ZIP at ${zipPath}`);
    return { zipPath };
  }

  const spinner = spin(`Creating ${skillName}.zip`);

  await createZip(skillPath, zipPath);

  spinner.succeed(`Created ${zipPath}`);
  return { zipPath };
}

/**
 * Create a ZIP archive from a skill folder, respecting ignore patterns.
 * Files are added at the root of the archive (not nested in a subfolder).
 * @param {string} srcDir
 * @param {string} zipPath
 * @returns {Promise<void>}
 */
function createZip(srcDir, zipPath) {
  return new Promise((resolve, reject) => {
    const output = createWriteStream(zipPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', resolve);
    archive.on('error', reject);

    archive.pipe(output);
    addFilesFiltered(archive, srcDir, '');
    archive.finalize();
  });
}

/**
 * Recursively add files to an archive, skipping ignored entries.
 * @param {import('archiver').Archiver} archive
 * @param {string} dirPath
 * @param {string} prefix - path prefix inside the archive
 */
function addFilesFiltered(archive, dirPath, prefix) {
  const entries = readdirSync(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    if (shouldIgnore(entry.name)) continue;

    const fullPath = join(dirPath, entry.name);
    const archivePath = prefix ? `${prefix}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      addFilesFiltered(archive, fullPath, archivePath);
    } else {
      archive.file(fullPath, { name: archivePath });
    }
  }
}
