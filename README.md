# CS2 Utility (working title)

An unofficial companion app for learning, saving and practising Counter-Strike 2 grenade lineups on iOS and Android. Not affiliated with or endorsed by Valve.

**Status:** Phase 1, architecture. The database schema exists; the mobile and admin apps do not yet.

## Contents

| Path | What it is |
| --- | --- |
| `supabase/migrations/` | Database schema, access rules and API functions |
| `supabase/seed.sql` | Maps, grenade types and throw techniques. No lineups. |
| `supabase/tests/` | Access and integrity checks |

## Run the database checks

Needs a local PostgreSQL 15 or later and a superuser account.

```sh
createdb cs2test
psql -d cs2test -v ON_ERROR_STOP=1 -f supabase/tests/schema_test.sql
```

The last line should read `ALL TESTS PASSED`. The test file stubs Supabase's auth, so run it only on an empty local database.

## Planned stack

Expo (React Native, TypeScript), Expo Router, TanStack Query, Zustand, Zod, Supabase.
