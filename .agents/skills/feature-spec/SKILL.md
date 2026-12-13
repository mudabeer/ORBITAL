---
name: feature-spec
description: >-
  Guides the creation of a feature specification for the next phase on specs/roadmap.md.
  Use this skill when the user asks to spec out a feature, start the next roadmap phase,
  or run the feature-spec workflow.
---

# Feature Spec Workflow

Create a structured feature specification under `specs/YYYY-MM-DD-<feature-name>/` before writing implementation code.

## Steps

1. **Gather Context**
   - Read `specs/roadmap.md` to identify the next unstarted phase (and check existing `specs/YYYY-MM-DD-*` folders to see what is already done or in progress).
   - Read `specs/mission.md` and `specs/tech-stack.md` for product principles, v1 boundaries, and module/stack constraints.

2. **Prepare Feature Branch**
   - Check `git status` and current branches.
   - Create and check out a feature branch for this work (e.g., `git checkout -b feat/<feature-name>`).

3. **Ask Clarifying Questions (Required Gate)**
   - **Important:** You *must* call `ask_question` **before** writing any spec files to disk.
   - Group questions across the three spec artifacts:
     - **Requirements (`requirements.md`):** Scope, UX/data decisions, edge cases, and non-goals.
     - **Plan (`plan.md`):** Task group breakdown, sequencing, and module boundaries.
     - **Validation (`validation.md`):** Automated tests, build/type checks, and manual verification needed before merging.

4. **Write Spec Artifacts**
   - Create directory `specs/YYYY-MM-DD-<feature-name>/` (using the current date and a lowercase hyphenated feature slug).
   - Write the following three files inside that directory:
     - `requirements.md` — Scope, decisions, context, and alignment with `specs/mission.md` and `specs/tech-stack.md`.
     - `plan.md` — Numbered task groups (`1.`, `2.`, `3.`, ...) with concrete, small deliverables.
     - `validation.md` — Objective criteria (tests, typecheck/build, manual checks) proving the implementation succeeded and is ready to merge.

5. **Confirm Before Coding**
   - Share clickable links to the three created files and confirm with the user before starting Task Group 1.

