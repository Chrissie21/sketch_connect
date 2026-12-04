# Local working rules

Start with [docs/AI_START_HERE.md](docs/AI_START_HERE.md), then [docs/STATUS.md](docs/STATUS.md) and [docs/BATCH_FORMAT.md](docs/BATCH_FORMAT.md). Fundfolk scope is in [docs/FUNDFOLK_PROTOTYPE_PLAN.md](docs/FUNDFOLK_PROTOTYPE_PLAN.md). This CLI is not an installed MCP server; agents in other projects need its absolute path.

- Keep code and documentation inside this project. Leave changes uncommitted until explicitly authorized.
- Prefer codebase-memory-mcp for code discovery.
- The user's Mac is resource constrained. Prefer pure Node checks and Go build/static checks. Do not repeat native smoke tests when existing evidence is sufficient.
- Current Fundfolk design is recorded in `docs/FUNDFOLK_OPENING.md` and `artifacts/fundfolk-result.json`. Update it by explicit ID. `apply`/`demo` now require explicit `--new-document` for creation; never use that flag on a retry. Use `prepare` for file-only asset work and `--no-export` when fresh previews are unnecessary.
- Runtime checks must reuse one disposable verification document with an explicit ID. Never create a new Sketch document on every retry.
- Do not run `verify-runtime.py --new-document` or create additional demo documents unless the user requests another native run or a new design requires it. Existing Pocket and original demo documents are user prototypes; preserve them.
- After an authorized native test, close only the disposable verification document. Never quit Sketch or close unrelated user documents. `cleanup-tests` is restricted to tagged verification documents with no unrelated page content; Sketch may auto-save them. Do not delete their files.
