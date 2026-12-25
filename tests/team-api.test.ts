import { describe, expect, it, vi } from 'vitest';
import { ArtifactViews, desktopPreview, teamApiAllowed, teamApiTeam, visibleAttention, VIEW_PREFIX } from '../src/team-api.js';

describe('teamApiTeam', () => {
  it('names the team a path acts in, and none for the read of every team', () => {
    expect(teamApiTeam('teams/t%201/loops')).toBe('t 1');
    expect(teamApiTeam('teams/t1/seen')).toBe('t1');
    expect(teamApiTeam('attention')).toBeNull();
  });
});

describe('teamApiAllowed', () => {
  it('admits the console routes for artifacts, knowledge and loops, by method', () => {
    expect(teamApiAllowed('GET', 'teams/t1/artifacts')).toBe(true);
    expect(teamApiAllowed('GET', 'teams/t1/artifacts/a1')).toBe(true);
    expect(teamApiAllowed('PATCH', 'teams/t1/artifacts/a1')).toBe(true);
    expect(teamApiAllowed('DELETE', 'teams/t1/artifacts/a1')).toBe(true);
    expect(teamApiAllowed('PUT', 'teams/t1/artifacts/a1/sharing')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/artifacts/a1/versions/3/restore')).toBe(true);
    expect(teamApiAllowed('GET', 'teams/t1/artifacts/a1/activity')).toBe(true);
    expect(teamApiAllowed('GET', 'teams/t1/artifacts/a1/runtime')).toBe(true);
    expect(teamApiAllowed('GET', 'teams/t1/artifacts/a1/state:dictionary')).toBe(true);
    expect(teamApiAllowed('GET', 'teams/t1/artifacts/a1/state/daily/2026-12-24')).toBe(true);
    expect(teamApiAllowed('PUT', 'teams/t1/artifacts/a1/state/daily/2026-12-24')).toBe(true);
    expect(teamApiAllowed('DELETE', 'teams/t1/artifacts/a1/state/daily/2026-12-24')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/artifacts/a1/state:query')).toBe(true);
    expect(teamApiAllowed('GET', 'teams/t1/artifacts/deleted')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/artifacts/deleted/a1/restore')).toBe(true);
    expect(teamApiAllowed('DELETE', 'teams/t1/artifacts/deleted/a1')).toBe(true);
    expect(teamApiAllowed('GET', 'teams/t1')).toBe(true);
    expect(teamApiAllowed('GET', 'teams/t1/configs')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/configs')).toBe(false);
    expect(teamApiAllowed('GET', 'teams/t1/knowledge/tree')).toBe(true);
    expect(teamApiAllowed('PATCH', 'teams/t1/knowledge/documents/d1')).toBe(true);
    expect(teamApiAllowed('GET', 'teams/t1/loops')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/loops')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/loops/l1/reply')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/loops/l1/forward')).toBe(true);
    expect(teamApiAllowed('GET', 'teams/t1/invites')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/invites')).toBe(true);
    expect(teamApiAllowed('DELETE', 'teams/t1/invites/i1')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/loops/read')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/loops/l1/follow-up')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/loops/l1/guidance')).toBe(true);
    expect(teamApiAllowed('GET', 'teams/t1/loops/l1')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/loops/l1/claim')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/loops/l1/decline')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/loops/l1/complete')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/loops/l1/snooze')).toBe(true);
    expect(teamApiAllowed('GET', 'teams/t1/loop-drafts')).toBe(true);
    expect(teamApiAllowed('PUT', 'teams/t1/loop-drafts/d1')).toBe(true);
    expect(teamApiAllowed('DELETE', 'teams/t1/loop-drafts/d1')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/loop-drafts/d1/send')).toBe(true);
    expect(teamApiAllowed('GET', 'attention')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/seen')).toBe(true);
  });

  it('refuses everything else', () => {
    expect(teamApiAllowed('POST', 'teams/t1/artifacts/a1/versions/1/view')).toBe(false);
    expect(teamApiAllowed('POST', 'teams/t1/artifacts')).toBe(false);
    expect(teamApiAllowed('POST', 'teams/t1/artifacts/a1/versions')).toBe(false);
    expect(teamApiAllowed('PUT', 'teams/t1/artifacts/a1')).toBe(false);
    expect(teamApiAllowed('DELETE', 'teams/t1')).toBe(false);
    expect(teamApiAllowed('POST', 'teams/t1/invites/i1/approve')).toBe(false);
    expect(teamApiAllowed('POST', 'teams/t1/members')).toBe(false);
    expect(teamApiAllowed('GET', 'teams/t1/members')).toBe(false);
    expect(teamApiAllowed('GET', 'profile')).toBe(false);
    expect(teamApiAllowed('POST', 'attention')).toBe(false);
    expect(teamApiAllowed('GET', 'teams/t1/seen')).toBe(false);
    expect(teamApiAllowed('GET', 'teams/t1/knowledge/documents/d1/attachments/x.png')).toBe(false);
    expect(teamApiAllowed('GET', 'teams/t1/knowledge/../../profile')).toBe(false);
    expect(teamApiAllowed('GET', 'teams/../profile')).toBe(false);
    expect(teamApiAllowed('GET', 'teams/t1/artifacts?x=1')).toBe(false);
    expect(teamApiAllowed('HEAD', 'teams/t1/artifacts')).toBe(false);
    expect(teamApiAllowed('POST', 'teams/t1/loop-drafts')).toBe(false);
    expect(teamApiAllowed('POST', 'teams/t1/loops/l1/delete')).toBe(false);
    expect(teamApiAllowed('DELETE', 'teams/t1/loops/l1')).toBe(true);
    expect(teamApiAllowed('POST', 'teams/t1/loops/l1/guidance/extra')).toBe(false);
    expect(teamApiAllowed('POST', 'teams/t1/artifacts/a1/runtime')).toBe(false);
    expect(teamApiAllowed('GET', 'teams/t1/artifacts/a1/state/../profile')).toBe(false);
    expect(teamApiAllowed('GET', 'teams/t1/artifacts/a1/state/..%2Fprofile')).toBe(false);
    expect(teamApiAllowed('GET', `teams/t1/artifacts/a1/state/${'a/'.repeat(9)}x`)).toBe(false);
    expect(teamApiAllowed('GET', 'teams/t1/artifacts/a1/state:query')).toBe(false);
    expect(teamApiAllowed('GET', 'teams/t1/artifacts/a1/live/socket')).toBe(false);
  });
});

describe('ArtifactViews', () => {
  const upstreamPolicy = "sandbox allow-scripts allow-popups; default-src 'none'; script-src 'self'; frame-ancestors https://app.example";
  function setup(now = { t: 1_000_000 }) {
    const mint = vi.fn(async () => ({ url: 'https://content.example/a/tok/', expiresAt: new Date(now.t + 60 * 60 * 1000).toISOString() }));
    const fetch = vi.fn(async (url: string, _init: { headers: Record<string, string> }) => new Response(`<p>${url}</p>`, {
      status: 200, headers: { 'content-type': 'text/html', etag: '"e1"', 'content-security-policy': upstreamPolicy, 'set-cookie': 'x=1' },
    }));
    const views = new ArtifactViews({ allowed: id => id === 't1', mint, fetch }, () => now.t);
    return { views, mint, fetch, now };
  }

  it('serves a version under a random key with the sandbox kept and this DSH as the frame parent', async () => {
    const { views, fetch } = setup();
    const { path } = await views.open('t1', 'a1', 2, 'http://127.0.0.1:4000/some/page');
    expect(path).toMatch(new RegExp(`^${VIEW_PREFIX}/[A-Za-z0-9_-]{43}/$`));
    const got = await views.serve(new Request(`http://127.0.0.1:4000${path}deck/index.html`, { headers: { 'if-none-match': '"e0"' } }));
    expect(got.status).toBe(200);
    expect(await got.text()).toBe('<p>https://content.example/a/tok/deck/index.html</p>');
    expect(fetch.mock.calls[0][1].headers).toEqual({ 'if-none-match': '"e0"' });
    const csp = got.headers.get('content-security-policy')!;
    expect(csp).toContain('sandbox allow-scripts allow-popups');
    expect(csp).toContain("frame-ancestors 'self' http://127.0.0.1:4000");
    expect(csp).not.toContain('app.example');
    expect(got.headers.get('set-cookie')).toBeNull();
    expect(got.headers.get('etag')).toBe('"e1"');
  });

  it('isolates desktop frames and their relative resources from DSH admission and web keys', async () => {
    const { views, fetch: upstream } = setup();
    const server = desktopPreview(views);
    try {
      const parent = 'dsh-app://app/';
      expect(server.origin('https://example.org')).toBeUndefined();
      const origin = await server.origin(parent);
      expect(origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
      const { path } = await views.open('t1', 'a1', 2, parent);
      const url = origin + path;
      upstream.mockResolvedValueOnce(new Response('page', { headers: { 'content-security-policy': upstreamPolicy + '; connect-src https://content.example/a/tok/' } }));
      const page = await fetch(url, { headers: { 'sec-fetch-site': 'cross-site', 'sec-fetch-dest': 'iframe' } });
      expect(await page.text()).toBe('page');
      expect(page.headers.get('content-security-policy')).toContain(`connect-src ${url}`);
      expect(page.headers.get('content-security-policy')).toContain('sandbox allow-scripts');
      const file = await fetch(url + 'data/chart.json');
      expect(file.headers.get('access-control-allow-origin')).toBe('null');
      expect(await file.text()).toContain('/a/tok/data/chart.json');
      const web = await views.open('t1', 'a1', 2, 'https://example.org');
      for (const target of [origin + web.path, origin + '/api', url + '../unknown/']) expect((await fetch(target)).status).toBe(404);
      expect((await fetch(url, { method: 'POST' })).status).toBe(404);
      views.clear();
      expect((await fetch(url)).status).toBe(404);
      expect(upstream).toHaveBeenCalledTimes(2);
    } finally { server.close(); }
  });

  it('keeps the injected page runtime under the view and fetches it from the platform root', async () => {
    const { views, fetch: upstream } = setup();
    const digest = 'a'.repeat(64);
    upstream.mockResolvedValueOnce(new Response(
      `<!doctype html><script src="/_rt/${digest}.js"></script><p>page</p>`,
      { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'content-length': '90' } },
    ));
    const { path } = await views.open('t1', 'a1', 2, 'https://panel.example/page');
    const index = await views.serve(new Request(`http://127.0.0.1:4000${path}`));
    const page = `<!doctype html><script src="_rt/${digest}.js"></script><p>page</p>`;
    expect(await index.text()).toBe(page);
    expect(index.headers.get('content-length')).toBe(String(Buffer.byteLength(page)));
    expect(upstream).toHaveBeenLastCalledWith('https://content.example/a/tok/', expect.anything());

    upstream.mockResolvedValueOnce(new Response('window.dsh = {};', { status: 200, headers: { 'content-type': 'text/javascript' } }));
    const runtime = await views.serve(new Request(`http://127.0.0.1:4000${path}_rt/${digest}.js`));
    expect(runtime.status).toBe(200);
    expect(await runtime.text()).toBe('window.dsh = {};');
    expect(upstream).toHaveBeenLastCalledWith(`https://content.example/_rt/${digest}.js`, expect.anything());

    upstream.mockClear();
    await views.serve(new Request(`http://127.0.0.1:4000${path}_rt/other.js`));
    expect(upstream).toHaveBeenLastCalledWith('https://content.example/a/tok/_rt/other.js', expect.anything());
  });

  it('stops streaming a desktop preview when the client closes it and stays available', async () => {
    const { views, fetch: upstream } = setup();
    const server = desktopPreview(views);
    let cancelled = false;
    try {
      const origin = await server.origin('dsh-app://app/');
      const { path } = await views.open('t1', 'a1', 2, 'dsh-app://app/');
      let timer: ReturnType<typeof setInterval> | undefined;
      const chunks = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new Uint8Array([1]));
          timer = setInterval(() => { if (controller.desiredSize !== null) controller.enqueue(new Uint8Array(4096)); }, 5);
        },
        cancel() { cancelled = true; if (timer) clearInterval(timer); },
      });
      upstream.mockResolvedValueOnce(new Response(chunks, { status: 200, headers: { 'content-type': 'application/octet-stream' } }));
      const close = new AbortController();
      const page = await fetch(origin + path + 'large.bin', { signal: close.signal });
      await page.body!.getReader().read();
      close.abort();
      for (let i = 0; i < 40 && !cancelled; i++) await new Promise(resolve => setTimeout(resolve, 25));
      expect(cancelled).toBe(true);

      upstream.mockResolvedValueOnce(new Response('still here', { status: 200, headers: { 'content-type': 'text/plain' } }));
      expect(await (await fetch(origin + path + 'next.txt')).text()).toBe('still here');
    } finally { server.close(); }
  });

  it('admits the desktop app as the frame parent, and no other non-web page', async () => {
    const { views } = setup();
    const desktop = await views.open('t1', 'a1', 1, 'dsh-app://app/teams/t1/artifacts/a1');
    const framed = await views.serve(new Request(`http://127.0.0.1:4000${desktop.path}`));
    expect(framed.headers.get('content-security-policy')).toMatch(/frame-ancestors 'self' dsh-app:\/\/app$/);
    for (const parent of ['dsh-app://shell/', 'other-app://app/', 'file:///app/index.html']) {
      const { path } = await views.open('t1', 'a1', 1, parent);
      const got = await views.serve(new Request(`http://127.0.0.1:4000${path}`));
      expect(got.headers.get('content-security-policy')).toMatch(/frame-ancestors 'self'$/);
    }
  });

  it('sends the bare key to its slash, and an unknown or expired key to a 404', async () => {
    const { views, now } = setup();
    const { path } = await views.open('t1', 'a1', 1, 'file:///app/index.html');
    const bare = await views.serve(new Request(`http://h${path.slice(0, -1)}`));
    expect(bare.status).toBe(302);
    expect(bare.headers.get('location')).toBe(path);
    expect((await views.serve(new Request(`http://h${VIEW_PREFIX}/nope/x`))).status).toBe(404);
    const framed = await views.serve(new Request(`http://h${path}`));
    expect(framed.headers.get('content-security-policy')).toContain("frame-ancestors 'self'");
    now.t += 61 * 60 * 1000;
    expect((await views.serve(new Request(`http://h${path}`))).status).toBe(404);
  });

  it('mints the address again near its end, and forgets keys on clear', async () => {
    const { views, mint, now } = setup();
    const { path } = await views.open('t1', 'a1', 1);
    now.t += 56 * 60 * 1000;
    await views.serve(new Request(`http://h${path}`));
    expect(mint).toHaveBeenCalledTimes(2);
    views.clear();
    expect((await views.serve(new Request(`http://h${path}`))).status).toBe(404);
  });

  it('keeps every file under its version, and answers a revalidation without a body', async () => {
    const { views, fetch } = setup();
    const { path } = await views.open('t1', 'a1', 1);
    for (const climb of ['%2e%2e/%2e%2e/api/profile', '../x', '.%2E/x', 'a%5c..%5cb'])
      expect((await views.serve(new Request(`http://h${path}${climb}`))).status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
    fetch.mockResolvedValueOnce(new Response(null, { status: 304, headers: { etag: '"e1"' } }));
    const same = await views.serve(new Request(`http://h${path}index.html`, { headers: { 'if-none-match': '"e1"' } }));
    expect(same.status).toBe(304);
    expect(same.headers.get('etag')).toBe('"e1"');
  });

  it('answers a refused file with a 404 that says nothing', async () => {
    const { views, fetch } = setup();
    fetch.mockResolvedValueOnce(new Response('secret detail', { status: 403 }));
    const { path } = await views.open('t1', 'a1', 1);
    const got = await views.serve(new Request(`http://h${path}x`));
    expect(got.status).toBe(404);
    expect(await got.text()).toBe('Not found');
  });
});

it('returns only enabled teams in attention, including for malformed responses', () => {
  const allowed = (id: string) => id === 'a';
  expect(visibleAttention({ teams: [{teamId:'a'}, {teamId:'b'}, null], total: 99 }, allowed)).toEqual({teams:[{teamId:'a'}]});
  expect(visibleAttention({error:'hidden'}, allowed)).toEqual({teams:[]});
});

it('revokes pending opens, pending renewals and fetches, even after permissions are restored', async () => {
  const addr = {url:'https://example.org/v/', expiresAt:new Date(1).toISOString()};
  let enabled = true;
  const mint = vi.fn(async () => addr), fetch = vi.fn(async () => new Response('secret'));
  const views = new ArtifactViews({ allowed: () => enabled, mint, fetch }, () => 1);
  const pending = views.open('t', 'a', 1); views.clear();
  await expect(pending).rejects.toThrow();
  const {path} = await views.open('t','a',1); const req = new Request('http://h'+path);
  enabled = false; expect((await views.serve(req)).status).toBe(404);
  enabled = true; const reading = views.serve(req); views.clear();
  expect((await reading).status).toBe(404); expect(fetch).not.toHaveBeenCalled();
  mint.mockResolvedValue({...addr, expiresAt:new Date(99999999).toISOString()});
  const next = await views.open('t','a',1); const response = views.serve(new Request('http://h'+next.path)); views.clear();
  expect((await response).status).toBe(404);
});
