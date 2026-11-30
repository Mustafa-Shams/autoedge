# CLAUDE.md — AutoEdge

## UI RULE (mandatory)

Everything created or changed in this project, big or small, must follow the new UI/UX design and be compatible with it: web pages, components, modals, toasts, empty/error/loading states, emails, PDFs/printables, error pages, copy tone, spacing, colours, fonts, icons, light/dark behaviour and mobile widths (390px and up).

- **Single source of truth:** `packages/ui-tokens/tokens.json` (theme G). `node packages/sync.mjs` copies it into the storefront, the staff portal and `backend/app/emails/tokens.json`; `node packages/sync.mjs --check` must pass. Rules: `docs/UI_SPEC.md` section 0. Emails: `backend/app/emails/theme.py` maps roles to tokens and `backend/app/emails/layout.py` is the one shared email layout (`docs/EMAIL_UI.md`).
- Never copy colour values into new places; read them from the tokens.
- **No feature is done until it is checked against the new UI. A change that uses the old look is a bug.**

UI compliance checklist (part of the Definition of Done; tick it in every report):
- [ ] Uses the design tokens from the single source of truth, no hard-coded one-off colours or fonts.
- [ ] Looks right at 390px, tablet and desktop.
- [ ] Light and dark behaviour checked where it applies.
- [ ] Loading, empty, error and success states exist and match the new UI.
- [ ] Emails use the shared layout; PDFs/printables use the new look.
- [ ] Copy follows the new UI tone.
- [ ] Screenshots attached for every visible change.

Read [AGENTS.md](AGENTS.md) first. It points to docs/HANDOFF.md, docs/REDESIGN.md and docs/DECISIONS.md, which are the authoritative description of the approved workflow. The redesign workflow is final: verify and finish it, do not redesign or remove features.

## HARD SAFETY RULES (obey in every session)

1. NEVER connect to the remote Neon database or any remote DB, and never read DATABASE_URL from backend/.env for tests. Tests use TEST_DATABASE_URL pointing to a disposable LOCAL PostgreSQL (owner's server: 127.0.0.1:55432, binaries in C:\pgsql\pgsql\bin). The fixtures in backend/tests/conftest.py and backend/app/core/test_database.py refuse any host other than localhost/127.0.0.1 and any URL containing neon.tech, railway or supabase. Keep that guard and its tests.
2. NEVER push, deploy, force-push, or run alembic against any remote database. The owner does those.
3. NEVER print, log or commit secrets (database URLs, SECRET_KEY, Brevo/Cloudinary keys, passwords).
4. Alembic migrations must be idempotent/safe and tested on a throwaway local database (upgrade, downgrade, re-upgrade). Never edit an already-applied migration (0001–0005); add a new one.
5. If a decision is ambiguous, ask the owner with 2–4 options (recommended first) and record the answer in docs/DECISIONS.md. Keep docs/HANDOFF.md current at the end of every task so another agent can resume.
6. Passwords are bcrypt hashes and must never be shown to anyone. Reset flows only.

## Running tests

```powershell
Set-Location backend
$env:TEST_DATABASE_URL = "postgresql://autoedge_test@127.0.0.1:55432/postgres"
.\venv\Scripts\python.exe -m pytest -q
```

Pytest creates a uniquely named child database, migrates it to head, and drops it at exit.
