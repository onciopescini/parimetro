# Security policy

## Reporting a vulnerability

Please do **not** open a public issue for a security problem. Use GitHub's private
"Report a vulnerability" form on this repository (Security → Advisories). Include what you
found, how to reproduce it and, if you can, a suggested fix. You will get a reply within a few
days.

## Scope

The deployed site is static files plus a set of Cloudflare Pages Functions in `web/functions/`:
the AI chat (`api/chat.ts`), optional sign-in (`api/auth/`, `api/me*`, `api/avvisi/`), the MCP
endpoint (`mcp.ts`), the reading pages and images (`comune/`, `og/`, `comuni.ts`), and `robots.txt`,
`sitemap.xml` and `llms.txt`. The Functions use a Cloudflare D1 database for the optional sign-in
and for daily counters. Things we especially care about:

- the AI chat: prompt injection that makes the code do anything other than the predefined
  questions, or that makes a model-written number reach the user;
- leakage of the OpenRouter API key, the Jev key, or the D1 and mail secrets (they must only live
  in Pages secrets);
- abuse of the endpoints (rate limit bypass, cross-origin use, daily caps bypass);
- the sign-in: codes and sessions are stored only as hashes, links are valid 15 minutes and
  single-use (see [docs/accesso.md](docs/accesso.md)); anything that lets one person read another
  person's saved towns, cards or chat history;
- secrets or personal data committed to the repository.

Accounts are optional. Without signing in the site stores nothing about the visitor. With
signing in, the site stores the email address (for the login link and the new-year alerts), the
saved towns, and the chat history and cards the visitor chooses to keep. The visitor can export
or delete all of it from the interface. The published data is public open data.

## If you deploy your own copy

- Never commit `.env`, `.dev.vars` or keys. The `.gitignore` already excludes them; check before
  every push.
- Set the daily caps for the chat (`CHAT_MAX_GIORNO`, `JEV_MAX_GIORNO`, see [docs/chat.md](docs/chat.md)).
- Keep the chat rate limit, or add a Cloudflare rate-limiting rule for real traffic.
- Set a spending cap on your OpenRouter key.
- Apply the database migrations in order, including the D1 schema for the sign-in.
