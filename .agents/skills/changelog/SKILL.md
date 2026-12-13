---
name: changelog
description: >-
  Keeps CHANGELOG.md up to date following Keep a Changelog conventions.
  Use this skill whenever completing a feature, phase, bug fix, or notable
  change, or when the user asks to update the changelog or prepare a release.
---

# Maintain Changelog

Keep `CHANGELOG.md` at the repository root accurate, concise, and aligned with [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## When to Update

- After completing a roadmap phase, feature, bug fix, or meaningful architectural/dependency change.
- Before committing or wrapping up work that changes user-facing behavior, 3D scene visuals, orbital math, APIs, or project tooling.
- When cutting a release (moving `[Unreleased]` items into a versioned `[x.y.z] - YYYY-MM-DD` section).

## Steps

1. **Inspect Recent Changes**
   - Run `git status -sb` and `git diff --stat` (or `git log -n 10 --oneline` for recent commits) to verify what actually changed.
   - Read the top of `CHANGELOG.md` to see existing `[Unreleased]` entries and avoid duplicates.

2. **Categorize Under `[Unreleased]`**
   - Group entries under standard Keep a Changelog headings (only include headings that have entries):
     - `Added` — new features, modules, specs, or capabilities.
     - `Changed` — updates to existing functionality, UI, or dependencies.
     - `Deprecated` — features marked for removal.
     - `Removed` — removed features or files.
     - `Fixed` — bug fixes.
     - `Security` — security or dependency vulnerability fixes.
   - Write concise, user- or developer-meaningful bullets referencing key paths or symbols (e.g., `src/orbital/`, `IssMarker.tsx`), not raw commit hashes or trivial noise.

3. **Keep Entries Honest & Clean**
   - Only document changes verified in the workspace or git history.
   - Preserve all existing versioned release sections unless fixing an obvious typo.
   - When releasing a version, move `[Unreleased]` items under `## [X.Y.Z] - YYYY-MM-DD`, leave `## [Unreleased]` empty (or ready for new items) at the top, and match the version in `package.json`.

