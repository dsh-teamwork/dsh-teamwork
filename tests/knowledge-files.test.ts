import { describe, expect, it, vi } from 'vitest';
import { FILES_PREFIX, KnowledgeFiles } from '../src/knowledge-files.js';

describe('KnowledgeFiles', () => {
  function setup(now = { t: 1_000_000 }) {
    const fetch = vi.fn(async (_team: string, _doc: string, name: string, _init: { headers: Record<string, string> }) => new Response(`online ${name}`, {
      status: 200, headers: { 'content-type': 'text/html', 'content-disposition': 'inline', etag: '"e1"', 'set-cookie': 'x=1' },
    }));
    const files = new KnowledgeFiles({ allowed: id => ['t1','t2'].includes(id), fetch }, () => now.t);
    return { files, fetch, now };
  }

  it('fetches every image under the current grant, without storing or replaying it after denial or loss of connection', async () => {
    const { files, fetch } = setup();
    const { path } = files.open('t1', 'd1');
    expect(path).toMatch(new RegExp(`^${FILES_PREFIX}/[A-Za-z0-9_-]{43}/$`));
    fetch.mockResolvedValueOnce(new Response('png', { headers: { 'content-type': 'image/png', etag: '"old"' } }));
    const image = () => files.serve(new Request(`http://h${path}chart.png`));
    const got = await image();
    expect(got.status).toBe(200);
    expect(await got.text()).toBe('png');
    expect(got.headers.get('content-type')).toBe('image/png');
    expect(got.headers.get('content-disposition')).toMatch(/^inline/);
    expect(got.headers.get('content-security-policy')).toMatch(/^sandbox/);
    expect(got.headers.get('x-content-type-options')).toBe('nosniff');
    expect(got.headers.get('cache-control')).toBe('no-store');
    expect(got.headers.get('etag')).toBeNull();
    fetch.mockResolvedValueOnce(new Response(null, { status: 403 })).mockRejectedValueOnce(new Error('offline'));
    expect((await image()).status).toBe(404);
    expect((await image()).status).toBe(404);
    expect(fetch).toHaveBeenCalledTimes(3);
    fetch.mockResolvedValueOnce(new Response('<svg/>', { headers: { 'content-type': 'image/svg+xml' } }));
    const svg = await files.serve(new Request(`http://h${path}page.svg`));
    expect(svg.headers.get('content-security-policy')).toMatch(/^sandbox/);
  });

  it('ignores old validators, strips cookies and downloads HTML rather than executing it', async () => {
    const { files, fetch } = setup();
    const { path } = files.open('t1', 'd1');
    const got = await files.serve(new Request(`http://h${path}${encodeURIComponent('notes v2.html')}`, { headers: { 'if-none-match': '"e0"' } }));
    expect(fetch).toHaveBeenCalledWith('t1', 'd1', 'notes v2.html', expect.objectContaining({ headers: {} }));
    expect(await got.text()).toBe('online notes v2.html');
    expect(got.headers.get('set-cookie')).toBeNull();
    expect(got.headers.get('content-disposition')).toBe('attachment');
    expect(got.headers.get('content-security-policy')).toMatch(/^sandbox/);
    fetch.mockResolvedValueOnce(new Response('data', { headers: { 'content-type': 'application/pdf' } }));
    const head = await files.serve(new Request(`http://h${path}spec.pdf`, { method: 'HEAD' }));
    expect([head.status, head.headers.get('content-disposition'), head.body]).toEqual([200, 'inline', null]);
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

  it('binds the platform lookup to the team and rejects in-flight reads after clear', async () => {
    const {files, fetch} = setup();
    expect(() => files.open('disabled','d1')).toThrow();
    const wrong = files.open('t2','d1');
    fetch.mockResolvedValueOnce(new Response(null,{status:404}));
    expect((await files.serve(new Request('http://h'+wrong.path+'chart.png'))).status).toBe(404);
    expect(fetch).toHaveBeenCalledWith('t2','d1','chart.png', expect.anything());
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
