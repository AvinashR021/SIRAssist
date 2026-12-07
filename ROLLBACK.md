# SIRAssist Rollback Guide

## Phase 0 checkpoint

- Baseline commit: `2ec5d5761381f2017e3b4380fa94d6b84259a4db`
- Stable tag: `v1.0-stable`
- Stable branch: `stable/v1.0`
- Development branch: `feature/ai-nlp-multilingual`
- GitHub repository: https://github.com/AvinashR021/SIRAssist
- Database dump: `C:\Users\avina_lxw1l2h\AppData\Local\Temp\vscode-agent-codex-sandbox-E3dlh9\SIRAssist-backups\sirassist_db-20261207-141728.sql`
- Schema copy: `C:\Users\avina_lxw1l2h\AppData\Local\Temp\vscode-agent-codex-sandbox-E3dlh9\SIRAssist-backups\schema-20261207-141728.sql`

The database dump is a local private backup and must never be committed or uploaded.

## Return to the original application

To inspect the stable checkpoint without changing the current branch:

```powershell
git switch stable/v1.0
```

The immutable tag can also be used:

```powershell
git switch --detach v1.0-stable
```

Do not use `git reset --hard` or `git clean` as a routine rollback. Preserve uncommitted work first.

## Restore the database

Back up the current database before restoring. Then use the private dump with a local MySQL account:

```powershell
mysql --host=localhost --port=3306 --user=root --password sirassist_db < `
  'C:\Users\avina_lxw1l2h\AppData\Local\Temp\vscode-agent-codex-sandbox-E3dlh9\SIRAssist-backups\sirassist_db-20261207-141728.sql'
```

Git rollback does not roll back database changes. Verify the target database and credentials before running a restore.

## Recover files and return to development

Recover an individual file from the checkpoint with:

```powershell
git restore --source=v1.0-stable -- path/to/file
```

Return to the AI development branch with:

```powershell
git switch feature/ai-nlp-multilingual
```

The upgraded application should only be treated as integrated after its feature branch has been reviewed and merged separately; `stable/v1.0` and `v1.0-stable` remain available for recovery.
