# CLAUDE.md — skillpush

## Project Overview

**skillpush** is a CLI tool that deploys Claude Skills across all three platforms with one command:
- **Claude Code** → copies skill folder to `~/.claude/skills/`
- **Claude API** → uploads via `POST /v1/skills` endpoint
- **claude.ai** → generates a ready-to-upload ZIP file and opens the upload page

## Tech Stack

- **Runtime**: Node.js 18+
- **Language**: JavaScript (ESM modules)
- **CLI framework**: `commander` (lightweight, widely used)
- **Dependencies**: Keep minimal — `commander`, `archiver` (for ZIP), `chalk` (for colored output), `ora` (for spinners)
- **No TypeScript** — keep it simple for contributors

## Project Structure

```
skillpush/
├── CLAUDE.md              # This file
├── README.md              # Project documentation (already written)
├── package.json           # npm package config
├── bin/
│   └── skillpush.js       # CLI entry point (#!/usr/bin/env node)
├── src/
│   ├── index.js           # Main orchestrator
│   ├── validate.js        # Validate SKILL.md format (YAML frontmatter + markdown)
│   ├── deploy-code.js     # Deploy to Claude Code (~/.claude/skills/)
│   ├── deploy-api.js      # Deploy to Claude API (POST /v1/skills)
│   ├── package-zip.js     # Generate ZIP for claude.ai
│   └── utils.js           # Shared utilities (logging, path resolution, config)
├── test/
│   ├── validate.test.js
│   ├── deploy-code.test.js
│   └── fixtures/
│       ├── valid-skill/
│       │   └── SKILL.md
│       └── invalid-skill/
│           └── SKILL.md
└── .github/
    └── workflows/
        └── ci.yml         # GitHub Actions CI
```

## Commands to Implement

### `skillpush deploy <skill-path> [options]`
Main command. Deploys a skill folder to all platforms.

```
skillpush deploy ./my-skill
skillpush deploy ./my-skill --targets code,api    # specific targets only
skillpush deploy ./my-skill --api-key sk-ant-...  # pass API key inline
```

**Flags:**
- `--targets <list>` — comma-separated: `code`, `api`, `zip` (default: all three)
- `--api-key <key>` — Anthropic API key (or reads from `ANTHROPIC_API_KEY` env var)
- `--code-dir <path>` — custom Claude Code skills directory (default: `~/.claude/skills/`)
- `--output <path>` — where to save the ZIP file (default: current directory)
- `--dry-run` — show what would happen without making changes
- `--force` — overwrite existing skill without confirmation

**Logic:**
1. Validate the skill folder (must have SKILL.md with valid YAML frontmatter containing `name` and `description`)
2. For `code` target: copy folder to `~/.claude/skills/<skill-name>/`
3. For `api` target: POST to `https://api.anthropic.com/v1/skills` with beta headers
4. For `zip` target: create `<skill-name>.zip` and optionally open the upload page

### `skillpush validate <skill-path>`
Checks if a skill folder is valid.

```
skillpush validate ./my-skill
```

**Checks:**
- SKILL.md exists
- YAML frontmatter is valid (between `---` markers)
- `name` field exists and is a valid slug (lowercase, hyphens, no spaces)
- `description` field exists and is under 200 characters
- No sensitive data patterns (API keys, passwords)
- Warn if description is over 130 chars (may be truncated in large skill collections)

### `skillpush package <skill-path> [--output <path>]`
Just creates the ZIP file for manual claude.ai upload.

### `skillpush list`
Lists skills currently installed in Claude Code (`~/.claude/skills/`).

## API Integration Details

### Claude API Upload (POST /v1/skills)

```javascript
const response = await fetch('https://api.anthropic.com/v1/skills', {
  method: 'POST',
  headers: {
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'anthropic-beta': 'skills-2025-10-02'
  },
  // Use FormData to upload files
  body: formData  // with display_title and files[]
});
```

The API expects:
- `display_title`: Human-readable name
- `files[]`: Each file in the skill folder, with `filename` relative to skill root

### Claude API List (GET /v1/skills)

```javascript
const response = await fetch('https://api.anthropic.com/v1/skills?source=custom', {
  headers: {
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'anthropic-beta': 'skills-2025-10-02'
  }
});
```

## Coding Standards

- Use `async/await` everywhere, no callbacks
- Graceful error handling — never crash without a helpful message
- Use `chalk` for colored output: green for success, yellow for warnings, red for errors
- Use `ora` spinners for operations that take time (API calls, file copying)
- Every function should be independently testable
- Use `node:fs/promises` and `node:path` (built-in modules, no extra deps)
- Add JSDoc comments to all exported functions
- Exit codes: 0 = success, 1 = validation error, 2 = deployment error

## Testing

- Use Node.js built-in test runner (`node --test`)
- Test fixtures in `test/fixtures/`
- Mock API calls in tests (don't hit real Anthropic API)
- Test validation logic thoroughly (valid/invalid YAML, missing fields, etc.)

## Build Order

Implement in this order:
1. `validate.js` + tests — foundational, everything depends on it
2. `deploy-code.js` + tests — simplest deployment target
3. `package-zip.js` + tests — ZIP generation
4. `deploy-api.js` + tests — API integration
5. `bin/skillpush.js` — wire up CLI with commander
6. `src/index.js` — orchestrator that calls all targets
7. Polish: error messages, dry-run mode, help text

## Important Notes

- The tool should work without an API key (just skip the API target with a warning)
- ZIP files should contain the skill folder as root (not nested)
- On macOS/Linux, after ZIP creation, offer to open claude.ai upload page with `open` command
- Respect `.gitignore` patterns when copying (skip node_modules, .git, etc.)
- The `name` field from SKILL.md frontmatter determines the folder name in Claude Code
