import { useEffect, useState, type ReactNode } from 'react';
import { Button, DetailSection, Select, SettingRow, Switch } from '@dsh-teamwork/ui';
import { localPanelOrigin, type PanelAccess, type PanelAccessChange, type PanelAccessMode } from '../panel.js';
import { api } from './api.js';
import { describe } from './request-error.js';
import { useT } from './messages.js';

export function accessSurface(href: string | undefined = typeof location !== 'undefined' ? location.href : undefined) {
  if (!href) return 'hidden';
  const page = new URL(href);
  if (localPanelOrigin(page)) return 'local';
  return page.protocol === 'dsh-app:' && page.host === 'app' && !page.username && !page.password ? 'desktop' : 'hidden';
}
type Remote = NonNullable<PanelAccess['remote']>;
type Run = (action: () => Promise<unknown>, done?: string) => Promise<boolean>;

export function useLocalAccess(run: Run) {
  const t = useT(), surface = accessSurface();
  const [data, setData] = useState<PanelAccess>(), [error, setError] = useState<null | {reason: unknown}>(null), [attempt, retry] = useState(0), [busy, lock] = useState(false);
  useEffect(() => {
    if (surface === 'hidden') return;
    let active = true;
    setError(null);
    setData(undefined);
    void (async () => { try { const result = await api.readAccess(); if (active) setData(result); } catch (reason) { if (active) setError({reason}); } })();
    return () => { active = false; };
  }, [attempt, surface]);
  async function save(change: PanelAccessChange) {
    if (surface === 'hidden' || !data?.remote || busy) return;
    lock(true);
    try { await run(async () => setData(await api.setAccess(change)), t('access.saved')); } finally { lock(false); }
  }
  return {surface, data, error, busy, retry: () => retry(n => n + 1), save};
}
export function AccessNotice({access}: { access: ReturnType<typeof useLocalAccess> }) {
  const t = useT();
  if (access.surface === 'hidden') return null;
  return access.error ? <p role="alert">{t('access.failed')} {describe(t, access.error.reason)} <Button size="sm" onClick={access.retry}>{t('common.retry')}</Button></p> : null;
}
export function RemoteAccessSettings({ run, children }: { run: Run; children?: ReactNode }) {
  const t = useT(), access = useLocalAccess(run);
  const remote = access.surface !== 'hidden' && access.data?.remote;
  if (!children && !remote && !access.error) return null;
  return <DetailSection title={t('phones.security')}>
    {children}
    <AccessNotice access={access} />
    {remote && access.data?.teams.filter(team=>team.relocated).map(team=><SettingRow key={team.id} title={team.name} description={`${t('access.moved')} ${team.relocated!.previous}`}>
      {team.relocated!.candidates.length ? team.relocated!.candidates.map(w=><Button key={w.id} size="sm" disabled={access.busy} onClick={()=>void access.save({teamId:team.id,relocatedId:w.id})}>{t('access.relink')} · {w.path}</Button>) : <span>{t('access.registerMoved')}</span>}
    </SettingRow>)}
    {remote && <RemoteSettings key={JSON.stringify(remote)} remote={remote} busy={access.busy} save={access.save} />}
  </DetailSection>;
}
function RemoteSettings({ remote, busy, save }: { remote: Remote; busy: boolean; save(change: PanelAccessChange): Promise<void> }) {
  const t = useT(); const [mode, setMode] = useState<PanelAccessMode>(remote.mode), [ids, setIds] = useState(remote.workspaceIds);
  const [folders,setFolders] = useState(remote.teamFolders ?? []);
  const extraFor = (path:string) => remote.workspaces.find(w=>w.path===path);
  const covered = (path:string) => mode === 'all' && !!extraFor(path);
  const folderChanges = folders.flatMap(({teamId,path,proof,granted},i)=>covered(path) || granted === remote.teamFolders?.[i]?.granted ? [] : [{teamId,proof,grant:granted}]);
  const visibleFolders = folders.filter(f=>!covered(f.path));
  const extras = remote.workspaces.filter(w=>!folders.some(f=>f.path===w.path));
  const scopeChanged = mode !== remote.mode || (mode === 'selected' && (ids.length !== remote.workspaceIds.length || ids.some(id => !remote.workspaceIds.includes(id))));
  const dirty = scopeChanged || folderChanges.length > 0;
  return <div className="twui-stack twui-remote-scope">
    <strong>{t('access.scope')}</strong>
    <p className="twui-muted">{t('access.remoteHint')}</p>
    <Select label={t('access.scope')} disabled={busy} value={mode} onChange={value => setMode(value as PanelAccessMode)}
      options={(['team','selected','all'] as const).map(value => ({value, label: t(`access.${value}`)}))} />
    {visibleFolders.length > 0 && <ul className="twui-setting-rows">{visibleFolders.map(folder => {
      const extra = extraFor(folder.path);
      const selected = mode === 'selected' && !!extra && ids.includes(extra.id);
      return <SettingRow key={folder.teamId} title={folder.name} description={folder.path}><Switch label={`${folder.name} · ${folder.path}`} disabled={busy} checked={folder.granted || selected} onChange={granted=>{
        if (extra && !granted) setIds(ids.filter(id=>id!==extra.id));
        setFolders(folders.map(f=>f===folder?{...f,granted}:f));
      }}/></SettingRow>;
    })}</ul>}
    {mode === 'selected' && (!extras.length ? <p className="twui-muted">{t('access.empty')}</p> : <ul className="twui-setting-rows">{extras.map(w =>
      <SettingRow key={w.id} title={w.title} description={w.path}><Switch label={`${w.title} · ${w.path}`} disabled={busy} checked={ids.includes(w.id)} onChange={checked => setIds(checked ? [...ids,w.id] : ids.filter(id => id !== w.id))} /></SettingRow>)}</ul>)}
    <div><Button size="sm" disabled={busy || !dirty} onClick={() => void save(scopeChanged ? { mode, workspaceIds: mode === 'selected' ? ids : [], ...(folderChanges.length ? {folderChanges} : {}) } : {folderChanges})}>{t('access.save')}</Button></div>
  </div>;
}
