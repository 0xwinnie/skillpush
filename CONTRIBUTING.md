# Contributing to skillpush

Thanks for your interest in contributing! Here's how to get started.

## Setup

```bash
git clone https://github.com/YOUR_USERNAME/skillpush.git
cd skillpush
npm install
```

## Development

```bash
# Run tests
npm test

# Test the CLI locally
node bin/skillpush.js deploy ./test/fixtures/valid-skill --dry-run
```

## Code Style

- ESM modules (`import`/`export`, not `require`)
- `async/await` for all async operations
- JSDoc comments on all exported functions
- Descriptive error messages — assume the user doesn't know what went wrong

## Pull Requests

1. Fork the repo and create your branch from `main`
2. Add tests for any new functionality
3. Ensure all tests pass (`npm test`)
4. Write a clear PR description explaining what and why

## Reporting Issues

Include:
- Your Node.js version (`node --version`)
- Your OS
- The command you ran
- The full error output
