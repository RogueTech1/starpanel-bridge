# Branches and delivery flow

- **main:** stable project history. Merge reviewed, validated release work here. Do not use it as the ongoing feature workspace.
- **develop:** integration/build branch for UI, board and dashboard changes. Use feature branches and PRs targeting develop for new work.
- **release/0.17:** versioned stabilization branch cut from a committed 0.17 candidate. Limit it to compatibility fixes, release documentation, build fixes and regression corrections. Future series use release/MAJOR.MINOR.

All three branch families use the same canonical Windows Actions build: tests, firmware compilation, installer packaging, packaged/installed smoke and downloadable evidence. Pull requests targeting these branches run the same checks. Open [Checks and Windows installer](https://github.com/RogueTech1/starpanel-bridge/actions/workflows/checks.yml), select the desired branch/run and download StarPanel-Bridge-Windows. Its evidence identifies the exact commit; do not treat another branch's green run as your candidate's validation.

After stabilization, open a release/0.17 → main PR. Merge fixes back into develop as well (or use a focused cherry-pick when a clean merge is not appropriate). For a main hotfix, merge/backport it to the active release branch and develop, then rerun checks on each resulting commit. Never force-push shared branches or assume branch protection was configured automatically.

The separate manual promotion workflow accepts a successful canonical main or release/MAJOR.MINOR run. It checks provenance, reuses that artifact and creates a draft release. Develop and PR artifacts cannot be promoted. Review and publish separately; pushes to these branches never publish a release automatically. See [CI/CD](CI-CD.md) for installer files, signing status, evidence and rollback.
