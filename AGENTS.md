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
