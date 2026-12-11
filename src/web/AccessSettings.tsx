import { useEffect, useState } from 'react';
import { Button, DetailSection } from '@dsh-teamwork/ui';
import { localPanelOrigin, type PanelAccess, type PanelAccessChange, type PanelAccessMode } from '../panel.js';
import { api } from './api.js';
import { useT } from './messages.js';

export function accessSurface(href: string | undefined = typeof location !== 'undefined' ? location.href : undefined) {
  if (!href) return 'hidden';
  const page = new URL(href);
  if (localPanelOrigin(page)) return 'local';
  return page.protocol === 'dsh-app:' && page.host === 'app' && !page.username && !page.password ? 'desktop' : 'hidden';
}
export const localAccessPanel = () => accessSurface() !== 'hidden';
type Remote = NonNullable<PanelAccess['remote']>;
type Run = (action: () => Promise<unknown>, done?: string) => Promise<boolean>;
export function AccessSettings({ run }: { run: Run }) {
  const t = useT();
  const surface = accessSurface();
  if (surface === 'desktop') return <p>{t('access.desktop')}</p>;
  return surface === 'local' ? <LocalSettings run={run} /> : null;
}
function LocalSettings({ run }: { run: Run }) {
  const t = useT();
  const [data, setData] = useState<PanelAccess>(), [error, setError] = useState(false), [attempt, retry] = useState(0), [busy, lock] = useState(false);
  useEffect(() => { let active = true; setError(false); api.readAccess().then(result => { if (active) setData(result); }, () => { if (active) setError(true); }); return () => { active = false; }; }, [attempt]);
  const save = async (change: PanelAccessChange) => { lock(true); try { await run(async () => setData(await api.setAccess(change)), t('access.saved')); } finally { lock(false); } };
  if (error) return <div role="alert">{t('access.failed')} <Button onClick={() => retry(n => n + 1)}>{t('common.retry')}</Button></div>;
  if (!data) return <p role="status">{t('settings.loading')}</p>;
  return <div className="twui-stack">
    {data.teams.length ? <><p className="twui-muted">{t('access.hint')}</p>{data.teams.map(team =>
      <DetailSection key={team.id} title={team.name}><label><input type="checkbox" checked={team.enabled} disabled={busy || !data.remote}
        onChange={e => void save({ teamId: team.id, enabled: e.target.checked })} /> {t('access.enabled')}</label></DetailSection>)}</> : <p>{t('access.none')}</p>}
    {data.remote && <RemoteSettings key={JSON.stringify(data.remote)} remote={data.remote} busy={busy} save={save} />}
  </div>;
}
function RemoteSettings({ remote, busy, save }: { remote: Remote; busy: boolean; save(change: PanelAccessChange): Promise<void> }) {
  const t = useT(); const [mode, setMode] = useState<PanelAccessMode>(remote.mode), [ids, setIds] = useState(remote.workspaceIds);
  const dirty = mode !== remote.mode || (mode === 'selected' && (ids.length !== remote.workspaceIds.length || ids.some(id => !remote.workspaceIds.includes(id))));
  return <DetailSection title={t('access.scope')}><div className="twui-stack">
    <p className="twui-muted">{t('access.remoteHint')}</p>
    <select aria-label={t('access.scope')} disabled={busy} value={mode} onChange={e => setMode(e.target.value as PanelAccessMode)}>
      {(['team','selected','all'] as const).map(value => <option key={value} value={value}>{t(`access.${value}`)}</option>)}
    </select>
    {mode === 'selected' && (!remote.workspaces.length ? <p className="twui-muted">{t('access.empty')}</p> : remote.workspaces.map(w => <label key={w.id} style={{ overflowWrap: 'anywhere' }}><input type="checkbox" disabled={busy} checked={ids.includes(w.id)} onChange={e => setIds(e.target.checked ? [...ids,w.id] : ids.filter(id => id !== w.id))} /> {w.title} <small className="twui-muted">{w.path}</small></label>))}
    <div><Button disabled={busy || !dirty} onClick={() => void save({ mode, workspaceIds: mode === 'selected' ? ids : [] })}>{t('access.save')}</Button></div>
  </div></DetailSection>;
}
