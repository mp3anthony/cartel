# 03-SPEC.md: Cartel

Locked invariants, scope, and the decisions recorded nowhere else. Requests are judged in or out of spec against section 1. The full sliced build spec and the original client requirements are in git history (before 2026-12-23); "Slice N" and section references in old code comments point there.

## 0. Locked Architecture Decisions

These are hard invariants per `CLAUDE.md` (Escalation triggers) — changing any of them mid-build
is a mandatory escalation back to you, not something a subagent decides on its own.

- **Platform:** React Native (Expo, managed workflow). Chosen over a mobile-web/PWA
  shell because the CRD calls for drag-to-reorder and animated transitions as v1
  requirements — Expo gives native gesture handling (`react-native-gesture-handler`)
  and animation (`react-native-reanimated`) without a bespoke native build pipeline.
- **Backend:** Supabase (Postgres + Realtime + Auth + RLS). Chosen because the
  non-negotiables require real-time cross-household sync (not polling) and
  globally-shared, cross-household location data governed by row-level access rules
  — Postgres RLS plus Supabase Realtime covers both without a bespoke server.
- **Identity:** Anonymous auth by default (Supabase anonymous sign-in), upgradeable
  to a linked account later. No login wall before first use — matches "build a list
  throughout the week" as the first thing a user does.
- **v1 scope is supermarkets only.** No other store type, anywhere in the data model
  or UI, until a later phase.
- **Sync is real-time, not manual-refresh or eventual.** Any slice touching shared
  (household) data must use a live subscription, not a pull-to-refresh pattern.
- **Location data is global and anonymous; list data is household-private.** These
  two data classes must never share a access-control path — a bug that leaks list
  contents into the crowdsourced location layer (or vice versa) is a hard invariant
  violation, not a normal bug.

## 1. Scope

**Problem:** list apps do not match the order you walk a supermarket, and people add items as they remember them, so shops mean backtracking and missed items.

**In scope:** households with equal members sharing lists in real time; personal lists; creating, renaming, duplicating and removing lists; adding, renaming, removing, checking off and drag-reordering items with quantity; a seeded supermarket catalog and attaching a list to a store; Shopping Mode in Layout order; crowdsourced, anonymous item locations with correction voting; finishing a shop, history, reusing lists and Home graphs; in-app feedback; leaving a household.

**Out of scope (deferred or rejected):** non-supermarket store types; any official supermarket API or directory integration; offline mode (later phase: view and tick offline, sync on reconnect); learned walking order (parked, #151).

**Definition of Done:** a household can shop at a supermarket using a shared list without missing items, with real-time updates across members and the list in Layout order.

## 2. Decisions

- **One household per user, and optional.** The app works fully solo. Redeeming a second invite is an explicit move or fails.
- **Invite codes are single-use and expire,** so a leaked code cannot admit a stranger later.
- **Scope is `household_id` alone** (null means personal); there is no `type` column.
- **Read policies compare with `=`, never `is not distinct from`:** `null = null` would be true and every householdless user would see every other's lists. Keep a policy test on this.
- **Removal is a soft delete** on `lists` and `list_items`: Supabase does not apply RLS to `DELETE` events, so a hard delete would reach every subscriber. `deleted_at` is filtered in the client, never in RLS (see `docs/conventions.md`).
- **Order:** manual order is a fractional key (ADR 0005); Layout order is computed at read time and never writes `position`. Sharing a list is one-way (ADR 0006).
- **Location tags carry no user, household or list attribution.** Check-off records (`location_checkoffs`) are a separate anonymous table from household `shop_sessions`, so the two data classes never share an access path.
- **A location correction needs a second, independent user** before it takes effect.
- **Navigation is React Navigation (`native-stack`), not Expo Router:** Expo Router would move the entry point and change the `vercel.json` output config on a working deploy.
