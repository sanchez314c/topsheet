# Development Workflow

Git workflow, branching strategy, and CI/CD for TopSheet.

---

## Branching

| Branch | Purpose |
|--------|---------|
| `main` | Stable, production-ready code |
| `feature/*` | New features |
| `fix/*` | Bug fixes |
| `docs/*` | Documentation-only changes |
| `chore/*` | Dependency updates, config changes |

Work happens on feature branches. Merge to `main` via pull request.

---

## Commit Messages

Follow conventional commits:

```
<type>: <short description>

[optional body]
```

Types:
- `feat` — new feature
- `fix` — bug fix
- `docs` — documentation only
- `style` — formatting, no logic change
- `refactor` — code restructuring
- `test` — adding or updating tests
- `chore` — build system, dependencies, config
- `perf` — performance improvement

Examples:
```
feat: add DeepSeek provider support
fix: resolve path traversal in file:read handler
docs: update API reference with new history endpoints
chore: bump electron-builder to 24.9.1
```

---

## Pull Request Process

1. Branch off `main`
2. Make changes with incremental commits
3. Update `CHANGELOG.md` under `## [Unreleased]`
4. Open a PR with a clear title and description
5. Include screenshots for UI changes
6. Ensure CI passes (type check + build on all platforms)
7. Merge when approved

---

## CI/CD

`.github/workflows/build.yml` runs automatically on every push and PR to `main`.

**Jobs:**
1. **Lint and type-check** — `tsc --noEmit` on Ubuntu/Node 20
2. **Build matrix** — 3 OS x 2 Node versions = 6 parallel build jobs

Matrix:
- OS: Ubuntu, macOS, Windows
- Node: 20.x, 22.x

Build artifacts are uploaded and available for download from the Actions run summary for 90 days.

The workflow does NOT auto-publish releases. See [DEPLOYMENT.md](DEPLOYMENT.md) for the release process.

---

## Local Pre-Commit Checklist

Before committing:
- [ ] `npx tsc --noEmit` passes with no errors
- [ ] App launches and basic functionality works
- [ ] No API keys or `.env` file in staged files
- [ ] `CHANGELOG.md` updated for meaningful changes
- [ ] New environment variables added to `.env.example`

---

## Versioning

Follows [Semantic Versioning](https://semver.org/):

- `MAJOR.x.x` — breaking changes to existing functionality
- `x.MINOR.x` — new features, backward compatible
- `x.x.PATCH` — bug fixes, no new features

Current: **1.0.0**
