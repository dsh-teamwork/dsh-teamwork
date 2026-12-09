import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { z } from 'zod/v4';
import type { PresetContext } from './preset-context.js';
import { say } from './messages.js';
const stampSchema = z.object({teamId:z.string(),id:z.string(),version:z.number().int().positive()});
export type PresetStamp = z.infer<typeof stampSchema> | null;
/**
 * The team preset revision each session started on, so a resumed session whose
 * preset has since changed is stopped instead of silently running the new one.
 *
 * Kept in a file of the plugin's own, beside the configuration cache, and not in
 * the session log: DSH refuses to reopen a session whose log holds an event type
 * it does not know, and a third-party plugin cannot write the ignorable records it
 * accepts. A fork is a new session id, so it starts without a stamp and takes the
 * revision it first runs on.
 */
export class PresetStamps {
  private stamps = new Map<string, z.infer<typeof stampSchema>>();
  private writes: Promise<void> = Promise.resolve();
  constructor(readonly path: string) {}
  /** Reads the file; a missing or unreadable one starts empty, since a lost stamp is retaken on the next request. */
  async load() {
    try {
      const raw = z.record(z.string(), stampSchema).parse(JSON.parse(await readFile(this.path, 'utf8')));
      this.stamps = new Map(Object.entries(raw));
    } catch { this.stamps = new Map(); }
  }
  get(sessionId: string): PresetStamp { return this.stamps.get(sessionId) ?? null; }
  set(sessionId: string, preset: Pick<PresetContext,'teamId'|'id'|'version'>) {
    this.stamps.set(sessionId, {teamId:preset.teamId,id:preset.id,version:preset.version}); return this.save();
  }
  clear(sessionId: string) { return this.stamps.delete(sessionId) ? this.save() : this.writes; }
  /** Writes are serialized and atomic, with the same 0600 file mode as the configuration cache. */
  private save() {
    const content = JSON.stringify(Object.fromEntries(this.stamps));
    this.writes = this.writes.catch(() => {}).then(async () => {
      await mkdir(dirname(this.path), { recursive: true, mode: 0o700 });
      const temporary = `${this.path}.${randomBytes(8).toString('hex')}.tmp`;
      try { await writeFile(temporary, content, { mode: 0o600 }); await rename(temporary, this.path); }
      finally { await rm(temporary, { force: true }); }
    });
    return this.writes;
  }
}
/** The stamp file sits beside the configuration cache: `teamwork-cache.json` → `teamwork-cache.sessions.json`. */
export function presetStampPath(cachePath: string) { return cachePath.replace(/(\.json)?$/, '.sessions.json'); }
export function sameRevision(stamp: PresetStamp, current: PresetContext) {
  return stamp?.teamId===current.teamId && stamp.id===current.id && stamp.version===current.version;
}
/**
 * The sandbox mode to set as a session takes `preset`: its own, when the session had no team preset or another one,
 * and nothing when it keeps the same preset (a resume, or a later version) or the member already chose a mode
 * (`modeChosen`), so a mode the member relaxed with `/permission` stays relaxed.
 */
export function startingSandbox(before: PresetStamp, preset: Pick<PresetContext,'teamId'|'id'|'sandbox'>, chosen: boolean) {
  return preset.sandbox && !chosen && (before?.teamId !== preset.teamId || before.id !== preset.id) ? preset.sandbox : undefined;
}
/**
 * Whether a session's log holds a sandbox mode the member chose: one in a session that has had a turn (a fork of one,
 * or one whose stamp was lost). A session with no turn yet holds only the host's default, which DSH Web writes from
 * its composer as it creates every session, so it is no choice to keep.
 */
export function modeChosen(events: readonly { type: string }[], lastTurn: number) {
  return lastTurn > 0 && events.some(event => event.type === 'sandbox/mode');
}
export function toolReport(preset: Pick<PresetContext,'requiredTools'|'optionalTools'>, lookup: (name:string)=>'available'|'conditional'|'missing'|'unknown') {
  return [...preset.requiredTools.map(name=>({name,required:true})),...preset.optionalTools.map(name=>({name,required:false}))].map(t=>({...t,state:lookup(t.name)}));
}
export function assertBlank(boundary: {openTurnStartSeq:unknown;lastTurn:number}) {
  if (boundary.openTurnStartSeq!==null || boundary.lastTurn>0) throw new Error(say('use.started'));
}
