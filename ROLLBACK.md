# SIRAssist Rollback Guide

## Phase 0 checkpoint

- Baseline commit: `2ec5d5761381f2017e3b4380fa94d6b84259a4db`
- Stable tag: `v1.0-stable`
- Stable branch: `stable/v1.0`
- Development branch: `feature/ai-nlp-multilingual`
- GitHub repository: https://github.com/AvinashR021/SIRAssist
- Database dump: `C:\Users\avina_lxw1l2h\Documents\SIRAssist-backups\sirassist_db-baseline-20261207-141728.sql`
- Schema copy: `C:\Users\avina_lxw1l2h\Documents\SIRAssist-backups\schema-baseline-20261207-141728.sql`

The database dump is a local private backup outside the Git repository and must never be committed or uploaded. SHA-256 verification was completed after relocation.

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
  'C:\Users\avina_lxw1l2h\Documents\SIRAssist-backups\sirassist_db-baseline-20261207-141728.sql'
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

## Phase 5 database migration rollback

Phase 5 adds `User_Account.preferred_language` and `Translation_Cache`. To roll back those schema additions after taking a current backup, run:

```powershell
mysql --host=localhost --port=3306 --user=root --password sirassist_db < database/migrations/rollback_phase5_ai_multilingual.sql
```

The migration is versioned and does not modify existing citizen, request, document, authentication, or relationship records.
