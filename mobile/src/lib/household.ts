import type { SupabaseClient } from '@supabase/supabase-js';

import { JWT_ISSUED_AT_FUTURE, retryOnJwtIssuedAtFuture } from './postgrestRetry';

export type Household = {
  id: string;
  name: string;
};

export type HouseholdState =
  | { status: 'none' }
  | { status: 'member'; household: Household; memberCount: number };

export type Invite = {
  code: string;
  expiresAt: string;
};

export type Outcome<T> = { ok: true; value: T } | { ok: false; message: string };

/**
 * The database raises bare machine-readable codes; this is where they become
 * something a person can act on. Doing the translation here rather than in each
 * screen keeps the wording consistent and means a new caller cannot accidentally
 * surface `invalid_or_expired_code` to a user.
 *
 * Anything unrecognised falls through with its own text rather than a generic
 * "something went wrong" — an unfamiliar error is exactly when detail is worth most.
 */
const MESSAGES: Record<string, string> = {
  not_authenticated: 'Your session expired. Restart the app to continue.',
  already_in_household:
    "You're already in a household. Leave it in Settings first, then try again.",
  household_would_be_deleted:
    "You're now the only member, so leaving would delete the household. Check the details and confirm again.",
  invalid_leave_request: 'Something went wrong leaving. Try again.',
  not_in_household: 'You need to be in a household first.',
  invalid_or_expired_code:
    "That code isn't valid. Codes are single-use and expire after 24 hours.",
  could_not_generate_code: 'Could not generate a code just now. Try again.',
  list_not_found: 'That list no longer exists.',
  not_list_owner: 'Only the person who made a list can share it.',
  already_shared: 'That list is already shared with your household.',
  item_not_tagged: 'This item needs an item location before it can be corrected.',
  correction_matches_current: "That's already where this item is, so there's nothing to correct.",
  already_voted: 'You already proposed or confirmed this correction. It needs a different person to confirm it.',
  nothing_checked:
    'Nothing new is checked since the last finish. Someone else may have just recorded this shop.',
  nothing_to_reset:
    'Nothing is ticked anymore. Someone else may have just reset or finished this list.',
  has_new_checks: 'Someone just checked something new. Finish the shop to record it.',
  invalid_ending: 'Something went wrong finishing this shop. Try again.',
  no_location: 'Attach a store to this list before finishing a shop.',
  item_not_found: 'That item is gone. Someone may have just removed it.',
  invalid_delta: "Couldn't change the quantity. Try again.",
  invalid_name: "That item name isn't valid. Check it and try again.",
  invalid_position: 'Could not work out where that goes. Reload the list and try again.',
  list_items_live_name_key: 'That item is already on this list.',
};

/**
 * Lists and items are written direct to table under RLS rather than through an RPC, so
 * their likeliest failure is not one of the named exceptions above. A `with check`
 * violation and a withheld column privilege both arrive as raw Postgres prose — `new
 * row violates row-level security policy for table "lists"`, `permission denied for
 * column household_id` — under SQLSTATE 42501. Falling those through verbatim would
 * hand a user the schema. They are predictable, so they get prose; the fallthrough
 * below stays for the errors that genuinely are unfamiliar.
 *
 * Both the code and the text are checked because the code is the reliable signal when
 * it is present and PostgREST does not always carry one (a network or gateway failure
 * surfaces through the same error shape with no SQLSTATE at all).
 *
 * The message stays table-agnostic on purpose: this fallback fires for whichever
 * table's RLS or column grant the caller tripped, and `locations.ts` (Slice 4) calls
 * the same `humanise()` — list-specific wording here would be wrong for a locations
 * denial.
 */
const DENIED = "You don't have access to that.";

const DENIAL_TEXT = [
  'violates row-level security policy',
  'permission denied for column',
];

/**
 * A request that never reached the server comes back with the browser's own words for it
 * (Safari "Load failed", Chrome "Failed to fetch", Firefox "NetworkError ..."), which mean
 * nothing to a shopper (#287 slice 6).
 */
const NO_CONNECTION = "Cartel couldn't connect. Check your connection and try again.";

const FETCH_FAILURE_TEXT = ['Load failed', 'Failed to fetch', 'NetworkError'];

export function humanise(error: { message: string; code?: string }): string {
  for (const [code, message] of Object.entries(MESSAGES)) {
    if (error.message.includes(code)) {
      return message;
    }
  }

  if (error.code === JWT_ISSUED_AT_FUTURE) {
    return "Cartel couldn't load just now. Try again in a moment.";
  }

  if (error.code === '42501' || DENIAL_TEXT.some((text) => error.message.includes(text))) {
    return DENIED;
  }

  if (FETCH_FAILURE_TEXT.some((text) => error.message.includes(text))) {
    return NO_CONNECTION;
  }

  return error.message;
}

export async function loadHouseholdState(
  client: SupabaseClient,
): Promise<Outcome<HouseholdState>> {
  // RLS scopes this to the caller's own household, so no filter is needed here and
  // adding one would imply the query is trusted to do the scoping. It is not.
  const { data, error } = await retryOnJwtIssuedAtFuture('household', () =>
    client.from('household_members').select('household_id, households(id, name)'),
  );

  if (error) {
    return { ok: false, message: humanise(error) };
  }

  if (!data || data.length === 0) {
    return { ok: true, value: { status: 'none' } };
  }

  const household = data[0].households as unknown as Household | null;

  if (!household) {
    return {
      ok: false,
      message: 'Your membership points at a household that no longer exists.',
    };
  }

  return {
    ok: true,
    value: { status: 'member', household, memberCount: data.length },
  };
}

export async function createHousehold(
  client: SupabaseClient,
  name: string,
): Promise<Outcome<string>> {
  const { data, error } = await client.rpc('create_household', {
    household_name: name.trim(),
  });

  if (error) {
    return { ok: false, message: humanise(error) };
  }

  return { ok: true, value: data as string };
}

export async function createInvite(
  client: SupabaseClient,
): Promise<Outcome<Invite>> {
  const { data, error } = await client.rpc('create_invite');

  if (error) {
    return { ok: false, message: humanise(error) };
  }

  const invite = data as { code: string; expires_at: string };

  return { ok: true, value: { code: invite.code, expiresAt: invite.expires_at } };
}

export async function redeemInvite(
  client: SupabaseClient,
  code: string,
): Promise<Outcome<string>> {
  const { data, error } = await client.rpc('redeem_invite', {
    invite_code: code,
  });

  if (error) {
    return { ok: false, message: humanise(error) };
  }

  return { ok: true, value: data as string };
}

export type LeaveResult = {
  /** `already_left`: the server said we were not in a household (a lost response or
   * another tab got there first). This call copied nothing. */
  outcome: 'left' | 'deleted' | 'already_left';
  copiedLists: number;
};

/**
 * Leaves the household (#90). A write, so no JWT-retry wrapper and no automatic retry.
 * `allowDelete` is the caller's statement that it showed the last-member warning; the
 * database refuses to delete the household without it.
 */
export async function leaveHousehold(
  client: SupabaseClient,
  options: { copyLists: boolean; allowDelete: boolean },
): Promise<Outcome<LeaveResult>> {
  const { data, error } = await client.rpc('leave_household', {
    p_copy_lists: options.copyLists,
    p_allow_delete: options.allowDelete,
  });

  if (error) {
    if (error.message.includes('not_in_household')) {
      return { ok: true, value: { outcome: 'already_left', copiedLists: 0 } };
    }
    // Deadlock with a concurrent finish or reset: Postgres aborted this side, nothing changed.
    if (error.code === '40P01') {
      return { ok: false, message: 'Something changed at the same moment. Try again.' };
    }
    return { ok: false, message: humanise(error) };
  }

  const row = Array.isArray(data) ? data[0] : null;

  if (!row || (row.outcome !== 'left' && row.outcome !== 'deleted')) {
    return { ok: false, message: 'Something went wrong leaving. Try again.' };
  }

  return {
    ok: true,
    value: { outcome: row.outcome, copiedLists: Number(row.copied_lists) || 0 },
  };
}
