# Project instructions

Keep puzzle rules and resource accounting in Blood. Keep rendering separate.
Use small deterministic scenarios and test normal and failed supply paths.
Record the compiler revision when behavior depends on the research toolchain.

## Preserve evidence for a future Zenn article

For each meaningful design decision, experiment, bug, or milestone, create or
update a Japanese Markdown note under docs/zenn/notes/ in the same change.
Copy docs/zenn/TEMPLATE.md to NNN-short-topic.md and link it from docs/zenn/README.md.
Preserve the question, alternatives, decision, tradeoffs, reproduction commands,
tool versions, inputs, expected and observed results, failures, fixes and remaining
questions. Link relevant code, public primary sources and sanitized visual evidence.
Explain how Blood affected the result. Separate measured results from proposals.
Use a stable revision or a relative link. Never invent timings or references.
Keep drafts unpublished unless explicitly asked to publish.

## Public repository hygiene

Use synthetic inputs. Never commit secrets, personal details, private conversations,
raw logs, workstation paths or unreviewed media. Check screenshots and metadata
manually. Use a public alias and a GitHub noreply address for commits.
Enable the hooks described in README.md and run scripts/scan staged before
committing and scripts/scan history before pushing. Resolve findings at the source.
Do not bypass scans or paste sensitive findings into issues or article notes.

## UI work

Before designing, implementing or changing any UI, read and apply the full
prompt in [docs/ui-design-prompt.md](docs/ui-design-prompt.md). Keep its wording
and all six sources intact. Document the comparison and the resulting shared
rules in docs/ui-spec.md when UI work begins. Use Apple HIG as the foundation.
Define one spacing scale, a grid, type styles, responsive behavior and accessible
interactions. Reuse those decisions across all screens and components.
Test keyboard navigation, visible focus, contrast, zoom, narrow and wide layouts,
and non-color cues for faults. Review the entire UI for inconsistencies and
record any remaining limitations with the evidence in the Zenn notes.

## Trunk-based development

- Keep main runnable. Sync with origin/main before starting and before integrating.
  Work directly on main in small, frequent, independently testable commits.
  If review requires a branch, keep it short-lived and integrate the same day
  where possible. Avoid long-lived development branches and force pushes.
- Split large changes into compatible steps. Hide incomplete behavior behind
  disabled-by-default flags and remove each flag after rollout.
- Add deterministic automated tests with behavior changes. Cover success,
  failure, boundaries and resource conservation. Reproduce bugs with a failing
  test before fixing them. Distinguish expected compiler diagnostics from crashes.
- Run scripts/test and git diff --cached --check before committing. Keep both
  Blood tests and Betterleaks enabled on every push and pull request. Check
  GitHub Actions on the exact revision after pushing. If main fails, stop new
  feature work and fix or revert the breaking change promptly. Report blocked
  checks explicitly. Never silence failures to make CI pass.

## Maintain the portfolio README

Update README.md in the same change whenever features, controls, screenshots,
demo availability, architecture, dependencies, setup, tests, costs, limitations,
roadmap, credits or licensing change. Keep instructions reproducible from a
clean clone. Distinguish shipped features from plans and verify links and output.
For each outside influence, record the creator, primary URL, scope of inspiration
and original decisions. Document any reused code, data or assets and their
license and attribution before inclusion. Never imply endorsement.
