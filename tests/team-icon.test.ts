import { expect, test } from 'vitest';
import { accountImage, teamIconAddress } from '../src/team-icon.js';
import { personAvatar, personInitial, pickPersonFace } from '../src/web/person-avatars.js';
import { pickTeamIcon, teamIcon } from '../src/web/team-icons.js';

test('passes a chosen background on, makes an uploaded picture this server’s address, and drops anything else', () => {
  expect(teamIconAddress('tw:dawn', 'https://example.com')).toBe('tw:dawn');
  expect(teamIconAddress('/api/avatars/Ab_9-x', 'https://example.com/')).toBe('https://example.com/api/avatars/Ab_9-x');
  for (const other of [null, undefined, '', 'tw:Dawn', 'https://elsewhere.example/x.png', '/api/avatars/../profile', 'javascript:alert(1)', '//evil.example/a'])
    expect(teamIconAddress(other, 'https://example.com')).toBeNull();
});

test('draws what the web console draws: the chosen background, else the one the id picks, with the team’s initials', () => {
  expect(teamIcon('tw:dawn', { id: 'a', name: 'Acme Infra' })).toMatchObject({ kind: 'art', art: { id: 'dawn' }, letters: 'AI' });
  expect(teamIcon(null, { id: 'a', name: 'design' })).toMatchObject({ kind: 'art', art: pickTeamIcon('a'), letters: 'D' });
  expect(teamIcon('tw:unknown', { id: 'b', name: 'x' })).toMatchObject({ kind: 'art', art: pickTeamIcon('b') });
  expect(teamIcon('https://example.com/api/avatars/p', { id: 'a', name: 'A' })).toEqual({ kind: 'image', src: 'https://example.com/api/avatars/p' });
});

test('loads an account’s kept picture from this server, still shows an old Google address, keeps a chosen face, and drops anything else', () => {
  expect(accountImage('/api/avatars/Ab_9-x', 'https://example.com/')).toBe('https://example.com/api/avatars/Ab_9-x');
  expect(accountImage('pf:tide.bun.left', 'https://example.com')).toBe('pf:tide.bun.left');
  expect(accountImage('https://lh3.googleusercontent.com/a/x', 'https://example.com')).toBe('https://lh3.googleusercontent.com/a/x');
  for (const other of [null, undefined, '', 'http://plain.example/x.png', '/api/avatars/../x', 'javascript:alert(1)', 'data:image/png;base64,AA', 'pf:tide.bun', 'pf:../x'])
    expect(accountImage(other, 'https://example.com')).toBeNull();
});

test('draws a person without a picture as the web console does: the face they chose, else the one their id picks, their name’s first letter', () => {
  expect(pickPersonFace('user-1')).toEqual(pickPersonFace('user-1'));
  expect(personAvatar(null, 'user-1')).toMatchObject({ kind: 'art', face: pickPersonFace('user-1') });
  expect(personAvatar('pf:tide.bun.left', 'user-1')).toMatchObject({ kind: 'art', face: { plate: 'tide', hair: 'bun', facing: 'left' } });
  expect(personInitial('ada', 'x@example.com')).toBe('A');
  expect(personInitial(null, 'bo@example.com')).toBe('B');
});
