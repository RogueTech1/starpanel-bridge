export function eligibleBuild(run,repository){
  return Boolean(repository && run?.head_repository?.full_name===repository &&
    run.path==='.github/workflows/checks.yml' && run.head_branch==='main' &&
    ['push','workflow_dispatch'].includes(run.event) && run.conclusion==='success');
}
