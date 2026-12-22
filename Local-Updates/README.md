# Local updates

This folder records **everything done on this machine that was not on the original upstream repository** (`syntexflowaiagency-blip/dineloop`). It is committed to the fork `buildbyquill/dineloop` so it can be reviewed from GitHub.

## Start here

| File | What it shows |
|---|---|
| [`COMMIT_LOG.md`](./COMMIT_LOG.md) | All 10 local commits with dates, subjects and per-commit file/line counts. |
| [`patches/`](./patches/) | Every commit as a `git format-patch` file, numbered oldest → newest. Apply with `git am Local-Updates/patches/0001-*.patch` etc. |
| [`UNPUBLISHED_WORK.md`](./UNPUBLISHED_WORK.md) | Work that is **not committed** yet, including the reason each change was made. |
| [`reports/`](./reports/) | The audit and implementation reports produced during the stabilization pass. |

## Demo credential

Local demo mode (`DATA_ADAPTER=local`, `NEXT_PUBLIC_DEMO_MODE=true`):

- Email / username: `admin@dineloop`
- Password: `admin1234`
- Role: owner

The account is enforced on every staff-account read, so it is recreated automatically if the store is deleted, reset, or its hash is corrupted. Override with `TF_DEMO_ADMIN_USERNAME` / `TF_DEMO_ADMIN_PASSWORD` if needed.

## Cleanup policy

Source files are **never** deleted by age — most of the application source is older than seven days by design. The seven-day rule applies only to generated artifacts (build logs, build caches, test output, machine-specific generated lists). Those were removed during the December 22, 2026 cleanup. Reference projects are preserved under `reference-projects/` and excluded from `npm` lint/build paths.
