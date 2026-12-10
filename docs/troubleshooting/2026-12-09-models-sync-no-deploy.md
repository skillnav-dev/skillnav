# /models data synced daily but live site stuck (2026-12-09)

## Symptom
`sync-models.yml` committed fresh pricing data to `main` every day (Dec 4–8),
but skillnav.dev/models still showed data from 2026-12-03.

## Cause
The sync job pushes with the default `GITHUB_TOKEN`. GitHub does not start
`on: push` workflows for pushes made with `GITHUB_TOKEN`, so `deploy.yml`
never ran after a bot commit. Last deploy run: 2026-12-03 (human push).

## Fix
`sync-models.yml` now records whether it pushed (`steps.commit.outputs.pushed`)
and, if so, runs `gh workflow run deploy.yml`. `workflow_dispatch` from
`GITHUB_TOKEN` is allowed; the job needs `permissions: actions: write`.

## Watch out
Any other workflow that commits to `main` with `GITHUB_TOKEN` and expects a
deploy needs the same dispatch step.
