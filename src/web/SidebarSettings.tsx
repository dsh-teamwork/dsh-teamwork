import { useRef, useState } from 'react';
import { Button, Icon, Input, DetailSection, Select } from '@dsh-teamwork/ui';
import type { PanelState } from '../panel.js';
import type { SidebarPreferences } from '../sidebar-types.js';
import { api } from './api.js';
import { useT } from './messages.js';
import { TeamIcon } from './TeamIcon.js';
import { SidebarBrandIcon } from './SidebarBrandIcon.js';

export function SidebarSettings({ state }: { state: PanelState }) {
  const t = useT();
  const initial = state.sidebar ?? { mode: 'single', name: 'short', customName: '', logo: '' };
  const [value, setValue] = useState<SidebarPreferences>(initial);
  const [baseline, setBaseline] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const locked = busy || reading;
  const dirty = JSON.stringify(value) !== JSON.stringify(baseline);
  const change = (patch: Partial<SidebarPreferences>) => { setValue(v => ({ ...v, ...patch })); setSaved(false); setError(''); };
  const upload = async (file?: File) => {
    if (!file || locked) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 500000) { setError(t('sidebar.imageError')); return; }
    setReading(true); setError('');
    try {
      const logo = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file); });
      change({ logo });
    } catch { setError(t('sidebar.imageError')); } finally { setReading(false); }
  };
  const label = value.name === 'custom' ? value.customName.trim() || t('sidebar.custom') : t(`sidebar.${value.name}`);
  const logo = (size: number) => value.logo ? <img src={value.logo} width={size} height={size} alt="" style={{ objectFit: 'contain' }} /> : <SidebarBrandIcon size={size} />;
  return <DetailSection title={t('sidebar.title')}>
    <p className="twui-muted">{t('sidebar.description')}</p>
    <div className="twui-navigation-settings">
      <div className="twui-navigation-modes" role="group" aria-label={t('sidebar.mode')}>
        {(['single', 'teams'] as const).map(mode => <button type="button" key={mode} className="twui-navigation-mode" aria-pressed={value.mode === mode} disabled={locked} onClick={() => change({ mode })}>
          <span className="twui-navigation-mode-icon"><Icon name={mode === 'single' ? 'panelLeftOpen' : 'layers'} size={20} /></span>
          <span className="twui-navigation-mode-copy"><strong>{t(`sidebar.${mode}`)}</strong><small>{t(`sidebar.${mode}Description`)}</small></span>
          <span className="twui-navigation-mode-check" aria-hidden="true">{value.mode === mode && <Icon name="check" size={12} />}</span>
        </button>)}
      </div>
      <div className="twui-navigation-editor">
        <div className="twui-navigation-fields">
          {value.mode === 'single' ? <>
            <div className="twui-stack" style={{ gap: 8 }}>
              <label htmlFor="teamwork-navigation-name" className="twui-label">{t('sidebar.name')}</label>
              <Select id="teamwork-navigation-name" label={t('sidebar.name')} value={value.name} disabled={locked}
                options={(['short', 'full', 'custom'] as const).map(name => ({ value: name, label: t(`sidebar.${name}`) }))}
                onChange={name => change({ name: name as SidebarPreferences['name'] })} />
              {value.name === 'custom' && <div className="twui-stack" style={{ gap: 4 }}><Input aria-label={t('sidebar.custom')} placeholder={t('sidebar.namePlaceholder')} value={value.customName} maxLength={60} disabled={locked} onChange={event => change({ customName: event.target.value })} /><span className="twui-subtle">{value.customName.length}/60</span></div>}
            </div>
            <div className="twui-stack" style={{ gap: 8 }}>
              <span className="twui-label">{t('sidebar.logo')}</span>
              <input ref={fileInput} type="file" hidden accept="image/png,image/jpeg,image/webp" disabled={locked} aria-label={t('sidebar.upload')} onChange={event => { void upload(event.target.files?.[0]); event.target.value = ''; }} />
              <button type="button" className="twui-navigation-upload" data-dragging={dragging || undefined} disabled={locked} aria-label={t(value.logo ? 'sidebar.replaceLogo' : 'sidebar.upload')}
                onClick={() => fileInput.current?.click()}
                onDragOver={event => { event.preventDefault(); if (!locked) setDragging(true); }}
                onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }}
                onDrop={event => { event.preventDefault(); setDragging(false); void upload(event.dataTransfer.files[0]); }}>
                <span className="twui-navigation-upload-logo">{logo(32)}</span>
                <span><strong>{t(reading ? 'sidebar.reading' : value.logo ? 'sidebar.replaceLogo' : 'sidebar.upload')}</strong><small>{t('sidebar.dropHint')}</small></span>
                <Icon name="plus" size={16} />
              </button>
              <span className="twui-subtle">{t('sidebar.imageHint')}</span>
              {value.logo && <div><Button size="sm" variant="ghost" disabled={locked} onClick={() => change({ logo: '' })}>{t('sidebar.resetLogo')}</Button></div>}
            </div>
          </> : <div className="twui-navigation-team-note"><Icon name="layers" size={22} /><h3>{t('sidebar.automatic')}</h3><p className="twui-muted">{t('sidebar.teamsHint')}</p></div>}
        </div>
        <aside className="twui-navigation-preview" aria-label={t('sidebar.preview')}>
          <span className="twui-navigation-preview-label">{t('sidebar.preview')}</span>
          <div className="twui-navigation-preview-shell">
            <div className="twui-navigation-preview-ghost" aria-hidden="true"><span /><span /></div>
            <div className="twui-navigation-preview-rows">
              {value.mode === 'teams' && state.teams?.length ? state.teams.map((team, index) => <div key={team.id} className="twui-navigation-preview-row" data-selected={index === 0 || undefined}><TeamIcon team={team} size={20} /><span>{team.name}</span></div>) : <div className="twui-navigation-preview-row" data-selected><span className="twui-navigation-preview-icon">{value.mode === 'single' ? logo(20) : <SidebarBrandIcon size={20} />}</span><span>{value.mode === 'single' ? label : 'Teamwork'}</span></div>}
            </div>
            <div className="twui-navigation-preview-lines" aria-hidden="true"><span /><span /><span /></div>
          </div>
          <p className="twui-subtle">{t('sidebar.previewHint')}</p>
        </aside>
      </div>
      {error && <p role="alert" className="twui-navigation-error"><Icon name="warning" size={16} />{error}</p>}
      <div className="twui-navigation-footer">
        <Button variant="primary" busy={busy} disabled={locked || !dirty || (value.mode === 'single' && value.name === 'custom' && !value.customName.trim())} onClick={async () => {
          setBusy(true); setError(''); setSaved(false);
          try { await api.saveSidebar(value); setBaseline(value); setSaved(true); } catch { setError(t('sidebar.saveError')); } finally { setBusy(false); }
        }}>{t('sidebar.save')}</Button>
        {saved ? <><span role="status" className="twui-navigation-saved"><Icon name="check" size={14} />{t('sidebar.saved')}</span><Button size="sm" onClick={() => window.location.reload()}>{t('sidebar.reload')}</Button></> : <span className="twui-subtle">{t('sidebar.applyHint')}</span>}
      </div>
    </div>
  </DetailSection>;
}
