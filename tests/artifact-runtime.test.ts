import { describe, expect, it } from 'vitest';
import {
  ARTIFACT_PROTOCOL, artifactCapabilities, artifactInitialize, artifactInitialization, artifactPageRequest,
  artifactRuntime, artifactStateRoute,
} from '../src/web/artifact-runtime.js';

describe('artifact runtime bridge', () => {
  it('accepts only this protocol and the runtime shape the platform returns', () => {
    expect(artifactInitialize({ jsonrpc: '2.0', id: 1, method: 'ui/initialize', params: { protocolVersion: ARTIFACT_PROTOCOL } }))
      .toEqual({ jsonrpc: '2.0', id: 1, method: 'ui/initialize', params: { protocolVersion: ARTIFACT_PROTOCOL } });
    expect(artifactInitialize({ jsonrpc: '2.0', id: 1, method: 'ui/initialize', params: { protocolVersion: 'dsh/9' } })).toBeNull();
    expect(artifactInitialize({ jsonrpc: '2.0', id: '1', method: 'ui/initialize', params: { protocolVersion: ARTIFACT_PROTOCOL } })).toBeNull();
    expect(artifactRuntime({ level: 'owner', capabilities: ['state'], version: 2, extra: true }))
      .toEqual({ level: 'owner', capabilities: ['state'], version: 2 });
    expect(artifactRuntime({ level: 'owner', capabilities: 'state', version: 2 })).toBeNull();
    expect(artifactRuntime({ capabilities: ['state'], version: 2.5 })).toBeNull();
  });

  it('grants state only for the version the panel is showing', () => {
    const runtime = { level: 'reader', capabilities: ['selection', 'state', 'live', 'who'], version: 3 };
    expect(artifactCapabilities(runtime, 3)).toEqual(['state']);
    expect(artifactCapabilities(runtime, 2)).toEqual([]);
    expect(artifactCapabilities({ ...runtime, capabilities: ['live'] }, 3)).toEqual([]);
    expect(artifactCapabilities(null, 3)).toEqual([]);
    expect(artifactInitialization(runtime, 3)).toEqual({
      protocolVersion: 'dsh/1', version: 3, capabilities: ['state'],
      words: {}, me: null, level: 'reader',
    });
  });

  it('checks and rebuilds page calls and rejects paths that escape the artifact', () => {
    expect(artifactPageRequest({
      jsonrpc: '2.0', id: 4, method: 'dsh/state',
      params: { op: 'query', collection: 'daily', where: [{ field: 'day', op: '>=', value: '2026-12-01' }], orderBy: [{ field: 'day', dir: 'desc' }], limit: 30, version: 99 },
    })).toEqual({
      jsonrpc: '2.0', id: 4, method: 'dsh/state',
      params: { op: 'query', collection: 'daily', where: [{ field: 'day', op: '>=', value: '2026-12-01' }], orderBy: [{ field: 'day', dir: 'desc' }], limit: 30 },
    });
    expect(artifactPageRequest({ jsonrpc: '2.0', id: 5, method: 'dsh/state', params: { op: 'set', path: 'reports/today', data: { n: 3 }, rev: 2, version: 99 } }))
      .toEqual({ jsonrpc: '2.0', id: 5, method: 'dsh/state', params: { op: 'set', path: 'reports/today', data: { n: 3 }, rev: 2 } });
    for (const path of ['../profile', 'a/../b', 'a/b/c/d/e/f/g/h/i', 'a\\b', 'a/b%2Fc', 'a'.repeat(65), '.', '..'])
      expect(artifactPageRequest({ jsonrpc: '2.0', id: 6, method: 'dsh/state', params: { op: 'get', path } })).toBeNull();
    expect(artifactPageRequest({ jsonrpc: '2.0', id: 6, method: 'dsh/state', params: { op: 'set', path: 'a', data: undefined } })).toBeNull();
    expect(artifactPageRequest({ jsonrpc: '2.0', id: 6, method: 'dsh/profiles', params: { ids: ['me'] } })).toBeNull();
    expect(artifactPageRequest({ jsonrpc: '2.0', id: 6, method: 'dsh/state', params: { op: 'query', collection: 'daily', where: [{ field: 'day', op: 'LIKE', value: 'x' }] } })).toBeNull();
  });

  it('maps calls to host state routes and pins them to the displayed version', () => {
    expect(artifactStateRoute('teams/t/artifacts/a', { op: 'get', path: 'daily/2026-12-24' }, 3)).toEqual({
      path: 'teams/t/artifacts/a/state/daily/2026-12-24', query: { version: '3' }, method: 'GET',
    });
    expect(artifactStateRoute('teams/t/artifacts/a', { op: 'set', path: 'reports/today', data: 3, rev: 1 }, 2)).toEqual({
      path: 'teams/t/artifacts/a/state/reports/today', query: { version: '2', rev: '1' }, method: 'PUT', body: { data: 3, rev: 1 },
    });
    expect(artifactStateRoute('teams/t/artifacts/a', { op: 'delete', path: 'reports/old', rev: 4 }, 2)).toEqual({
      path: 'teams/t/artifacts/a/state/reports/old', query: { version: '2', rev: '4' }, method: 'DELETE',
    });
    expect(artifactStateRoute('teams/t/artifacts/a', { op: 'query', collection: 'daily', where: [], orderBy: [], limit: 10 }, 5)).toEqual({
      path: 'teams/t/artifacts/a/state:query', query: { version: '5' }, method: 'POST',
      body: { collection: 'daily', where: [], orderBy: [], limit: 10 },
    });
  });
});
