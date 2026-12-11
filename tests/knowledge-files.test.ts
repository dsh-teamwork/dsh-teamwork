import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { FILES_PREFIX, KnowledgeFiles } from '../src/knowledge-files.js';

describe('KnowledgeFiles', () => {
  let dir = '';
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'knowledge-files-'));
    await writeFile(join(dir, 'chart.png'), 'png');
    await writeFile(join(dir, 'page.svg'), '<svg onload="alert(1)"/>');
  });
  afterAll(() => rm(dir, { recursive: true, force: true }));

  function setup(now = { t: 1_000_000 }) {
    const held: Record<string, string> = { 'chart.png': 'chart.png', 'page.svg': 'page.svg' };
    const local = vi.fn((team: string, _doc: string, name: string) => (team === 't1' && Object.hasOwn(held, name) ? { path: join(dir, held[name]!), digest: `d-${name}` } : undefined));
    const fetch = vi.fn(async (_team: string, _doc: string, name: string, _init: { headers: Record<string, string> }) => new Response(`online ${name}`, {
      status: 200, headers: { 'content-type': 'text/html', 'content-disposition': 'inline', etag: '"e1"', 'set-cookie': 'x=1' },
    }));
    const files = new KnowledgeFiles({ allowed: id => ['t1','t2'].includes(id), local, fetch }, () => now.t);
    return { files, local, fetch, now };
  }

  it('serves a file the copy holds from it, typed by its name, under a sandbox, revalidated by its digest', async () => {
    const { files, fetch } = setup();
    const { path } = files.open('t1', 'd1');
    expect(path).toMatch(new RegExp(`^${FILES_PREFIX}/[A-Za-z0-9_-]{43}/$`));
    const got = await files.serve(new Request(`http://h${path}chart.png`));
    expect(got.status).toBe(200);
    expect(await got.text()).toBe('png');
    expect(got.headers.get('content-type')).toBe('image/png');
    expect(got.headers.get('content-disposition')).toMatch(/^inline/);
    expect(got.headers.get('content-security-policy')).toMatch(/^sandbox/);
    expect(got.headers.get('x-content-type-options')).toBe('nosniff');
    const same = await files.serve(new Request(`http://h${path}chart.png`, { headers: { 'if-none-match': '"d-chart.png"' } }));
    expect(same.status).toBe(304);
    const svg = await files.serve(new Request(`http://h${path}page.svg`));
    expect(svg.headers.get('content-security-policy')).toMatch(/^sandbox/);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('asks the platform for any other file, as the member, keeping none of its cookies and downloading what is not an image', async () => {
    const { files, fetch } = setup();
    const { path } = files.open('t1', 'd1');
    const got = await files.serve(new Request(`http://h${path}${encodeURIComponent('notes v2.html')}`, { headers: { 'if-none-match': '"e0"' } }));
    expect(fetch).toHaveBeenCalledWith('t1', 'd1', 'notes v2.html', expect.objectContaining({ headers: { 'if-none-match': '"e0"' } }));
    expect(await got.text()).toBe('online notes v2.html');
    expect(got.headers.get('set-cookie')).toBeNull();
    expect(got.headers.get('content-disposition')).toBe('attachment');
    expect(got.headers.get('content-security-policy')).toMatch(/^sandbox/);
    // A revalidation keeps the file the browser has: it names no type or disposition over it.
    fetch.mockResolvedValueOnce(new Response(null, { status: 304, headers: { etag: '"e1"' } }));
    const same = await files.serve(new Request(`http://h${path}spec.pdf`, { headers: { 'if-none-match': '"e1"' } }));
    expect([same.status, same.headers.get('content-type'), same.headers.get('content-disposition'), same.headers.get('etag')]).toEqual([304, null, null, '"e1"']);
  });

  it('refuses an unknown or expired key, a name that climbs, and a refused file, saying nothing', async () => {
    const { files, fetch, now } = setup();
    const { path } = files.open('t1', 'd1');
    for (const bad of ['%2e%2e', '..%2fx', 'a%5cb', '%E0%A4%A']) expect((await files.serve(new Request(`http://h${path}${bad}`))).status).toBe(404);
    expect((await files.serve(new Request(`http://h${FILES_PREFIX}/nope/chart.png`))).status).toBe(404);
    expect((await files.serve(new Request(`http://h${path.slice(0, -1)}`))).status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
    fetch.mockResolvedValueOnce(new Response('secret', { status: 403 }));
    const refused = await files.serve(new Request(`http://h${path}x.bin`));
    expect([refused.status, await refused.text()]).toEqual([404, 'Not found']);
    now.t += 61 * 60 * 1000;
    expect((await files.serve(new Request(`http://h${path}chart.png`))).status).toBe(404);
  });

  it('binds the copy lookup to the team and rejects in-flight local and remote reads after clear', async () => {
    const {files, local, fetch} = setup();
    expect(() => files.open('disabled','d1')).toThrow();
    const wrong = files.open('t2','d1');
    fetch.mockResolvedValueOnce(new Response(null,{status:404}));
    expect((await files.serve(new Request('http://h'+wrong.path+'chart.png'))).status).toBe(404);
    expect(local).toHaveBeenCalledWith('t2','d1','chart.png');
    for (const name of ['chart.png','remote.bin']) {
      const {path} = files.open('t1','d1'); const response = files.serve(new Request('http://h'+path+name));
      files.clear(); expect((await response).status).toBe(404);
    }
  });

  it('forgets every key on clear', async () => {
    const { files } = setup();
    const { path } = files.open('t1', 'd1');
    files.clear();
    expect((await files.serve(new Request(`http://h${path}chart.png`))).status).toBe(404);
  });
});
