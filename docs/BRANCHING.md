# Branches and delivery

**develop** is the integration branch. Target feature and fix PRs here. Review the exact green commit, check the installer evidence and reconcile [acceptance](RELEASE-ACCEPTANCE.md) before promotion.

**main** is the only release branch. Promote tested work through a reviewed PR or an authorized fast-forward. Recheck the resulting main commit. Merge any main hotfix back into develop and run CI again. Never force-push shared history.

[Checks and Windows installer](https://github.com/RogueTech1/starpanel-bridge/actions/workflows/checks.yml) runs on both branches and PRs targeting them. For a preview, open the run for the intended SHA and download StarPanel-Bridge-Windows. Verify SHA256SUMS.txt and build-evidence.json.

Only a successful main push or manual main build from this repository is eligible for the manual draft workflow. Dispatch it from main. It reuses the checked artifact without rebuilding. Publication requires a separate decision. See [CI/CD](CI-CD.md).
