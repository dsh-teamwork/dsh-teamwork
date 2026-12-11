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
type Team = PanelAccess['teams'][number];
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
  return <div className="twui-stack"><p className="twui-muted">{t('access.hint')}</p>{error ? <div role="alert">{t('access.failed')} <Button onClick={() => retry(n => n + 1)}>{t('common.retry')}</Button></div> : !data ? <p role="status">{t('settings.loading')}</p> : !data.teams.length ? <p>{t('access.none')}</p> : data.teams.map(team => <TeamAccess key={JSON.stringify([team.id, team.enabled, team.mode, team.workspaceIds])} team={team} busy={busy} save={save} />)}</div>;
}
function TeamAccess({ team, busy, save }: { team: Team; busy: boolean; save(change: PanelAccessChange): Promise<void> }) {
  const t = useT(); const [mode, setMode] = useState<PanelAccessMode>(team.mode), [ids, setIds] = useState(team.workspaceIds);
  const dirty = mode !== team.mode || (mode === 'selected' && (ids.length !== team.workspaceIds.length || ids.some(id => !team.workspaceIds.includes(id))));
  return <DetailSection title={team.name}><div className="twui-stack"><label><input type="checkbox" checked={team.enabled} disabled={busy} onChange={e => void save({ teamId: team.id, enabled: e.target.checked })} /> {t('access.enabled')}</label>
    {team.enabled && <><label className="twui-stack">{t('access.scope')}<select disabled={busy} value={mode} onChange={e => setMode(e.target.value as PanelAccessMode)}>{(['team','selected','all'] as const).map(value => <option key={value} value={value}>{t(`access.${value}`)}</option>)}</select></label>
      {mode === 'selected' && (!team.workspaces.length ? <p className="twui-muted">{t('access.empty')}</p> : team.workspaces.map(w => <label key={w.id} style={{ overflowWrap: 'anywhere' }}><input type="checkbox" disabled={busy} checked={ids.includes(w.id)} onChange={e => setIds(e.target.checked ? [...ids,w.id] : ids.filter(id => id !== w.id))} /> {w.title} <small className="twui-muted">{w.path}</small></label>))}
      <div><Button disabled={busy || !dirty} onClick={() => void save({ teamId: team.id, mode, workspaceIds: mode === 'selected' ? ids : [] })}>{t('access.save')}</Button></div></>}
  </div></DetailSection>;
}
