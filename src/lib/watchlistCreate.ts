// Creating a list (docs/chino, watchlist 8.7.1, 8.7.4): what the dialog says
// about a name before it is sent, and about the server's answer. Pure:
// watchlistCreate.test.ts runs it under node --test.

import { caseOf, failureReason } from './loadFailure.ts';

/** The most characters a list's name has (8.7.4); the field takes no more. */
export const LIST_NAME_MAX = 60;

/** What went wrong, and where the dialog says it: under the field, as the
 *  design system's field shows an error, or in an error banner at the
 *  dialog's top. */
export type CreateProblem = { field: string } | { banner: string };

/** "You already have a list called Sunday nights." - the list's name as the
 *  person has it. */
export function nameTaken(name: string): string {
  return `You already have a list called ${name}.`;
}

export const CREATE_WORDS = {
  noName: 'Give the list a name.',
  tooMany: 'You have as many lists as an account can have. Delete one first.',
  failed: "Couldn't create the list.",
} as const;

/** The name as it is kept: without the spaces at its ends. */
export function listName(typed: string): string {
  return typed.trim();
}

/**
 * What the dialog says before it sends the name, checked when create list is
 * pressed: an empty name, or one of the account's lists already has it,
 * whatever the capitals; null where it can be sent.
 */
export function nameProblem(typed: string, lists: readonly { name: string }[]): CreateProblem | null {
  const name = listName(typed);
  if (!name) return { field: CREATE_WORDS.noName };
  const same = lists.find((l) => l.name.trim().toLowerCase() === name.toLowerCase());
  return same ? { field: nameTaken(same.name) } : null;
}

/**
 * What the dialog says when the server refused the list or couldn't make it.
 * chino-api answers 409 with "name exists" for a name the account already
 * has - a list made on another device since - and with "too many lists" at
 * the account's limit; anything else couldn't create the list, with the
 * cause's sentence.
 */
export function createFailure(error: unknown, typed: string): CreateProblem {
  const status = (error as { status?: unknown } | null)?.status;
  const said = error instanceof Error ? error.message.trim().toLowerCase() : '';
  if (status === 409 && said === 'name exists') return { field: nameTaken(listName(typed)) };
  if (status === 409 && said === 'too many lists') return { banner: CREATE_WORDS.tooMany };
  return { banner: `${CREATE_WORDS.failed} ${failureReason(caseOf(error, 'list'))}` };
}
