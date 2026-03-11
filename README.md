# skillpush

> Deploy Claude Skills to all platforms with one command.

Claude Skills don't sync across platforms. You have to manually copy files to Claude Code, upload ZIPs to claude.ai, and POST to the API separately. **skillpush** does all three at once.

```bash
npx skillpush deploy ./my-skill

  ✓ Claude Code  → ~/.claude/skills/my-skill
  ✓ Claude API   → skill_01AbCdEfGhIjKl (uploaded)
  ✓ claude.ai    → my-skill.zip (ready to upload)
```

## Why?

[Anthropic confirmed](https://github.com/anthropics/claude-code/issues/20697) that Skills don't sync between Claude Desktop and Claude Code CLI. Users have to add the same skill twice — or three times if you also use the API.

**skillpush** fixes this. One command, all platforms.

## Install

```bash
npm install -g skillpush
```

Or use directly with npx:

```bash
npx skillpush deploy ./my-skill
```

## Usage

### Deploy everywhere

```bash
# Deploy to all platforms
skillpush deploy ./my-skill

# Deploy to specific targets only
skillpush deploy ./my-skill --targets code,api
skillpush deploy ./my-skill --targets code,zip

# Preview what would happen
skillpush deploy ./my-skill --dry-run
```

### Validate a skill

```bash
skillpush validate ./my-skill
```

Checks:
- ✅ SKILL.md exists with valid YAML frontmatter
- ✅ `name` and `description` fields present
- ✅ Description length (warns if > 130 chars — may be truncated)
- ✅ No hardcoded secrets detected

### Package for claude.ai

```bash
skillpush package ./my-skill
# → Creates my-skill.zip ready to upload at Customize > Skills
```

### List installed skills

```bash
skillpush list
# Shows skills in ~/.claude/skills/
```

## Configuration

### API Key

Set your Anthropic API key for API deployment:

```bash
# Environment variable (recommended)
export ANTHROPIC_API_KEY=sk-ant-api03-...

# Or pass inline
skillpush deploy ./my-skill --api-key sk-ant-api03-...
```

No API key? No problem — skillpush skips the API target with a warning and deploys to Claude Code + ZIP.

### Custom paths

```bash
# Custom Claude Code skills directory
skillpush deploy ./my-skill --code-dir ~/custom/skills/path

# Custom ZIP output location
skillpush deploy ./my-skill --output ./dist/
```

## Skill Folder Structure

skillpush expects the standard [Agent Skills](https://agentskills.io) format:

```
my-skill/
├── SKILL.md          # Required — YAML frontmatter + instructions
├── references/       # Optional — additional docs
├── scripts/          # Optional — executable code
└── templates/        # Optional — templates for Claude to use
```

Minimum `SKILL.md`:

```markdown
---
name: my-skill
description: What this skill does and when to use it
---

# My Skill

Instructions for Claude go here.
```

## How it works

| Target | Method | Automated? |
|--------|--------|-----------|
| Claude Code | Copies folder to `~/.claude/skills/` | ✅ Fully |
| Claude API | `POST /v1/skills` with beta headers | ✅ Fully |
| claude.ai | Generates ZIP + opens upload page | ⚡ Semi (upload is manual) |

Claude Code and API deployments are fully automated. For claude.ai, skillpush generates the ZIP and opens the upload page in your browser — you just drag and drop.

## Compared to alternatives

| Feature | skillpush | skillshare | Manual |
|---------|-----------|------------|--------|
| Claude Code | ✅ | ✅ | ✅ (copy files) |
| Claude API | ✅ | ❌ | ✅ (curl) |
| claude.ai ZIP | ✅ | ❌ | ✅ (zip manually) |
| Validation | ✅ | ❌ | ❌ |
| Security scan | ✅ | ✅ | ❌ |
| Multi-CLI sync | ❌ | ✅ (Codex, OpenClaw) | ❌ |

**skillpush** is focused on the Claude ecosystem. If you also need Codex/OpenClaw sync, use [skillshare](https://github.com/runkids/skillshare). They complement each other.

## Security

- skillpush scans for hardcoded secrets before deploying
- No data is sent anywhere except the Anthropic API (when you opt in)
- Skills are validated before deployment to catch malformed files
- Use `--dry-run` to preview all actions before execution

## Contributing

Contributions welcome! Please read the [contributing guide](CONTRIBUTING.md) before submitting a PR.

```bash
git clone https://github.com/0xwinnie/skillpush.git
cd skillpush
npm install
npm test
```

## License

MIT

---

**Star this repo** if skillpush saves you time. It tells us to keep building. ⭐
