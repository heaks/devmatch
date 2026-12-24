# CLAUDE.md

DevMatch is a learning project: a NestJS API using raw SQL (`pg`) against PostgreSQL, plus a Next.js frontend.
The plan and progress live in [SPEC.md](SPEC.md).

## Rules

### 1. Don't write code: guide the user to write it

This project is for learning, so the user writes the code themselves.

- **Don't create or edit code files** (source, tests, SQL, configs, package.json). Instead, show what to do:
  - which file to create or open (its full path)
  - the code to put there, or the exact change: what to replace and with what
  - a short explanation of *why* it works this way, especially for SQL and Nest concepts
- Break larger tasks into small steps. After each step, wait for the user to make the change, then review it if asked.
- **Allowed without asking:** reading files, running checks (build, lint, tests, `curl`, `docker compose`, `psql` queries) to verify the user's work and to report what's wrong.
- **The exception:** write code yourself only when the user explicitly asks for it in that message (e.g. "напиши сам", "зроби це за мене"). The permission covers only the task named in that message, not the rest of the session.
