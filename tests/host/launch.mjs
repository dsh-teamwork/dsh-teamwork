// This DSH's sign-in URL for its own web server, as the plugin finds it (src/index.ts): 0.2.2's
// `connection.authenticatedUrl`, or 0.2.3's `webserver/entry-url` entry that carries a single token.
export function launchUrl(ctx, webServer) {
  const origin = webServer.getOrigin();
  if (typeof ctx.connection.authenticatedUrl === 'function') return ctx.connection.authenticatedUrl(origin);
  const entries = [];
  ctx.emit(webServer, 'webserver/entry-url', origin, entries);
  const root = new URL(origin);
  const found = entries.find(entry => {
    const url = new URL(entry.url);
    return url.origin === root.origin && url.pathname === root.pathname && url.searchParams.getAll('token').length === 1;
  });
  if (!found) throw new Error('This DSH offers no sign-in address for its web server.');
  return found.url;
}
