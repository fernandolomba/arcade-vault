---
name: spec-impl-game
description: Implements an approved spec for a new game exactly like /spec-impl, and once all steps are done runs the skin-designer agent and, when it finishes, the mobile-porter agent (sequentially, never in parallel).
disable-model-invocation: true
argument-hint: <NN-spec-name>
allowed-tools: Read, Glob, Grep, Edit, Write, Agent, AskUserQuestion, Bash(git status:*), Bash(git branch:*), Bash(git checkout:*), Bash(git log:*), Bash(git diff:*), Bash(git stash:*), Bash(git add:*), Bash(git commit:*), Bash(git show:*), Bash(cat:*), Bash(ls:*)
---

# /spec-impl-game — /spec-impl + skin-designer + mobile-porter

## Session context

Current repository state:
!`git status --short`

Current branch:
!`git branch --show-current`

Specs available in this folder:
!`ls specs/ 2>/dev/null || echo "The specs/ folder does not exist"`

Workflow config:
!`cat specs/.spec-config.yml 2>/dev/null || echo "No config file — defaults apply: AutoCreateBranch: true, AutoCommitSteps: false"`

---

## Instructions

The received argument is: `$ARGUMENTS`

### Part A — Implement the spec (identical to /spec-impl)

Read `.claude/skills/spec-impl/SKILL.md` and follow its Phases 1–4 **exactly as written** (identify the spec, validate it is Approved, create/switch the branch, implement step by step with pauses), using the session context above and the argument `$ARGUMENTS`. Every rule there applies unchanged: the Approved-state block, the working-tree check, `AutoCreateBranch` / `AutoCommitSteps`, pausing after each step, no improvisation, no out-of-scope work.

Do not replace its final message ("✅ All steps of the plan are implemented…") with anything shorter; show it, then continue to Part B.

If Part A stops for any reason (spec not Approved, user declines, ambiguity unresolved, steps not all completed), **stop here**. Do not run Part B.

### Part B — Post-implementation agents (sequential)

Only when the **last step of the plan is completed and the user has accepted it**, run these two agents **one after the other, never in parallel** (never put both Agent calls in the same message):

1. **`skin-designer`** — launch it in the foreground with the Agent tool (`subagent_type: "skin-designer"`). Prompt: tell it which game/spec was just implemented (spec file, game id, branch) and ask it to audit that the game has at least 3 skins (clásico as default, neon and retro) and to write specs in Borrador for any missing ones. It only audits and writes specs; it does not implement.
2. **Wait until `skin-designer` has returned its result.** Summarize its findings to the user in a few lines.
3. **`mobile-porter`** — only now, launch it in the foreground (`subagent_type: "mobile-porter"`). Prompt: tell it which game/spec was just implemented and ask it to audit that the game looks and plays well on mobile (browser and PWA) using `specs/11-controles-tactiles.md` as reference, and to write specs in Borrador for anything missing. It only audits (Playwright) and writes specs; it does not implement.
4. **Wait until `mobile-porter` has returned**, then summarize its findings.

If either agent fails, report the error and ask the user how to proceed; do not skip ahead silently.

### Part C — Final report

Finish with:

```
✅ Spec implemented and reviewed by agents.

Spec:           specs/NN-slug.md
skin-designer:  <spec(s) written, or "no gaps found">
mobile-porter:  <spec(s) written, or "no gaps found">

Next steps:
  1. Verify the acceptance criteria and mark the spec as "Implementado".
  2. Review any new Borrador specs; implement them via /spec-impl once Aprobado.
```

Remember: `games-catalog.md` and the Supabase migration must have been updated as part of the spec when a game is added (see CLAUDE.md). The agents' specs are implemented later via `/spec-impl`, never here.
