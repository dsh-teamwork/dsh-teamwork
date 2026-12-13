import { useEffect, useRef, useState } from 'react';
import { Button, Confirm, Icon } from '@dsh-teamwork/ui';
import type { DirectoryListing, Host } from './host.js';
import { LocalDirectoryPath } from './LocalDirectoryPath.js';
import { useT } from './messages.js';

// For a missing starting folder only. Once browsing, the Host supplies the actual parent paths.
function parent(path: string) {
  const windows = /^[A-Za-z]:[\\/]|^\\\\/.test(path);
  const root = windows ? (path.match(/^(?:[A-Za-z]:[\\/]|\\\\[^\\]+\\[^\\]+\\?)/)?.[0] ?? '') : '/';
  if (path.length <= root.length) return undefined;
  const at = windows ? Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/')) : path.lastIndexOf('/');
  return at < root.length ? root : path.slice(0,at);
}
const code = (e: unknown) => (e as {rpcError?:{code?:string}} | null)?.rpcError?.code;
export function TeamDirectoryPicker({host, start, close, select}: {host:Host;start:string;close():void;select(path:string):Promise<boolean>}) {
  const t = useT(); const [target, go] = useState({path:start, initial:true});
  const [listing,setListing] = useState<DirectoryListing>(), [error,fail] = useState(''), [hidden,showHidden] = useState(false), [saving,save] = useState(false);
  const callbacks = useRef({close,select}); callbacks.current = {close,select};
  useEffect(()=>{
    const controller = new AbortController(), {signal} = controller;
    setListing(undefined); fail('');
    void (async()=>{
      let path = target.path;
      for (;;) {
        try { const next = await host.uiWorkspace.listDirectory(path,signal); if (!signal.aborted) setListing(next); return; }
        catch (reason) {
          if (signal.aborted) return;
          // Desktop rejects list with unavailable, without guaranteeing a data.capability field.
          if (target.initial && code(reason)==='directory-picker/unavailable') {
            const picked=await host.uiWorkspace.pickDirectory(); if (signal.aborted) return;
            if (!picked || await callbacks.current.select(picked)) callbacks.current.close();
            return;
          }
          const up = parent(path);
          if (!target.initial || code(reason)!=='directory-picker/unreadable' || !up) throw reason;
          path=up;
        }
      }
    })().catch(e=>{if(!signal.aborted) fail(e instanceof Error?e.message:String(e));});
    return ()=>controller.abort();
  },[host,target]);
  const enter=(path:string)=>{setListing(undefined);go({path,initial:false});};
  return <Confirm wide title={t('teams.workspaceChange')} confirmLabel={t('teams.directoryUse')} cancelLabel={t('common.cancel')} onCancel={close} busy={saving} confirmDisabled={!listing || !!error} onConfirm={async()=>{
    if (!listing) return; save(true); try { if(await select(listing.path)) close(); } finally {save(false);}
  }}>
    {error ? <p role="alert">{error}</p> : !listing ? <p role="status">{t('artifacts.loading')}</p> : <div className="twui-directory-browser">
      <div className="twui-directory-location" aria-label={t('teams.directoryPath')}>
        <Icon name="folder"/><LocalDirectoryPath path={listing.path}/>
        <Button size="sm" disabled={saving || listing.crumbs.length < 2} onClick={()=>enter(listing.crumbs[listing.crumbs.length-2]!.path)}>{t('teams.directoryUp')}</Button>
      </div>
      <div className="twui-directory-entries">{listing.entries.some(e=>hidden||!e.hidden) ? listing.entries.filter(e=>hidden||!e.hidden).map(e=><Button key={e.path} icon="folder" trailingIcon="chevronRight" variant="ghost" disabled={saving} onClick={()=>enter(e.path)}>{e.name}</Button>) : <p className="twui-muted">{t('teams.directoryEmpty')}</p>}</div>
      <label><input type="checkbox" checked={hidden} onChange={e=>showHidden(e.target.checked)}/> {t('teams.directoryHidden')}</label>
    </div>}
  </Confirm>;
}
