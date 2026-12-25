# CS2 Utility (working title)

An unofficial companion app for learning, saving and practising Counter-Strike 2 grenade lineups on iOS and Android. Not affiliated with or endorsed by Valve.

**Status:** Phase 2. The five tabs, map lists, lineup details, key sequences and practice mode work against a database. Staff can sign in and create, publish and verify lineups in the built-in editor. Mirage has an interactive plan for choosing a lineup by where it lands. Public accounts, community submissions, plans of the other maps and offline downloads are not built yet.

## Contents

| Path | What it is |
| --- | --- |
| `apps/mobile/` | Expo app. `app/` holds routes, `src/features/` the screens, `src/ui/` the design system |
| `packages/domain/` | Data schemas and logic shared with the future admin app |
| `supabase/migrations/` | Database schema, access rules and API functions |
| `supabase/seed.sql` | Maps, grenade types and throw techniques. No lineups. |
| `supabase/demo.sql` | Placeholder lineups for development only |
| `supabase/content/` | Mirage drafts and the Mirage plan (safe to run again) |
| `supabase/updates/` | One-file updates for a development database that already has data |
| `supabase/tests/` | Access and integrity checks |

## Run the app

Needs Node 22.13 or later, pnpm, and a Supabase project.

1. In the Supabase SQL editor, run the files in `supabase/migrations/` in order, then `seed.sql`. For a development project, also run `demo.sql`.
2. Copy `apps/mobile/.env.example` to `apps/mobile/.env` and fill in the project address and its publishable key (`sb_publishable_...`).
3. Start it:

```sh
pnpm install
pnpm mobile
```

Press `i` for the iOS simulator, `a` for Android or `w` for a browser.

A web preview of `main` is published at https://isaashymvbekov.github.io/cs2-utility/ after every push.

In GitHub Codespaces, dependencies install by themselves. Create `apps/mobile/.env`, then run `npx pnpm@10 preview` to build the app and open it in a browser tab.

## Make someone an administrator

Add the person under Authentication > Users in Supabase, then run this with their address:

```sql
update user_access set role = 'admin'
where user_id = (select id from auth.users where email = 'name@example.com');
```

## Checks

```sh
pnpm typecheck
pnpm lint
pnpm test
```

Database checks need a local PostgreSQL 15 or later and a superuser account. They stub Supabase's auth, so use an empty local database:

```sh
createdb cs2test
psql -d cs2test -v ON_ERROR_STOP=1 -f supabase/tests/schema_test.sql
```
