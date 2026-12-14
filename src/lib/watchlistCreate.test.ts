// node --test (type stripping, Node >= 22.18). Excluded from the app's tsc program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CREATE_WORDS, LIST_NAME_MAX, createFailure, listName, nameProblem, nameTaken } from './watchlistCreate.ts';

const lists = [{ name: 'Watchlist' }, { name: 'Sunday nights' }];
const refused = (status: number, said: string) => Object.assign(new Error(said), { status });

test('8.7.1: an empty name is checked when create list is pressed: "Give the list a name.", under the field', () => {
  assert.deepEqual(nameProblem('', lists), { field: 'Give the list a name.' });
  assert.deepEqual(nameProblem('   ', lists), { field: CREATE_WORDS.noName });
});

test("8.7.4: a name the account has already, whatever the capitals: \"You already have a list called Sunday nights.\"", () => {
  assert.deepEqual(nameProblem('sunday nights', lists), { field: 'You already have a list called Sunday nights.' });
  assert.deepEqual(nameProblem('  Sunday Nights ', lists), { field: nameTaken('Sunday nights') });
  assert.equal(nameProblem('Friday', lists), null);
  // Kept without the spaces at its ends; at most 60 characters.
  assert.equal(listName('  Friday  '), 'Friday');
  assert.equal(LIST_NAME_MAX, 60);
});

test("8.7.4: the server's answers - a name made on another device since, the account's limit, any other failure", () => {
  assert.deepEqual(createFailure(refused(409, 'name exists'), ' Friday '), { field: 'You already have a list called Friday.' });
  assert.deepEqual(createFailure(refused(409, 'too many lists'), 'Friday'), {
    banner: 'You have as many lists as an account can have. Delete one first.',
  });
  // Anything else couldn't create the list, with the cause's sentence.
  const failed = createFailure(refused(503, 'request failed (503)'), 'Friday');
  assert.ok('banner' in failed && failed.banner.startsWith("Couldn't create the list. "), JSON.stringify(failed));
  const offline = createFailure(new TypeError('Failed to fetch'), 'Friday');
  assert.ok('banner' in offline && offline.banner.startsWith(CREATE_WORDS.failed), JSON.stringify(offline));
});
