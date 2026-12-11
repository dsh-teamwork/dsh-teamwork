/** The relay client gives ordinary calls 20 seconds; leave most of that for the real host call. */
export const VERIFY_WAIT_MS = 3000;
const MAX_WAITERS = 32, MAX_WAIT_BYTES = 1024 * 1024;
export type WaitStop = 'retry' | 'denied' | 'cancelled';
type Target = {pair:string; stream?:string; promptSession?:string};
type Waiting = Target & {stop:(reason:WaitStop)=>void};
export class VerificationWaits {
  private entries=new Set<Waiting>();
  private bytes=0;
  constructor(private pending:()=>boolean,private verify:(signal:AbortSignal)=>Promise<boolean>) {}
  cancel(test:(entry:Target)=>boolean,why:WaitStop='cancelled') {
    for(const e of this.entries) if(test(e)) e.stop(why);
  }
  hasStream(pair:string,stream:string) {return [...this.entries].some(e=>e.pair===pair && e.stream===stream);}
  /** Exactly one of dispatch/stop can win. Removing the slot and aborting the verifier happen before either callback. */
  wait<T>(target:Target, body:unknown, signal:AbortSignal|undefined, dispatch:()=>T|Promise<T>, stopped:(why:WaitStop)=>T):Promise<T> {
    if(signal?.aborted) return Promise.resolve(stopped('cancelled'));
    if(this.entries.size>=MAX_WAITERS) return Promise.resolve(stopped('retry'));
    const size=Buffer.byteLength(JSON.stringify(body)??'');
    if(this.bytes+size>MAX_WAIT_BYTES)return Promise.resolve(stopped('retry'));
    return new Promise<T>((resolve,reject)=>{
      const controller=new AbortController(), deadline=Date.now()+VERIFY_WAIT_MS;
      const abort=()=>finish('cancelled');
      const entry={...target,stop:(why:WaitStop)=>finish(why)};
      const finish=(why?:WaitStop)=>{
        if(!this.entries.delete(entry))return;
        this.bytes-=size;clearTimeout(timer);signal?.removeEventListener('abort',abort);controller.abort();
        try{resolve(why?stopped(why):dispatch());}catch(e){reject(e);}
      };
      const timer=setTimeout(()=>finish('retry'),VERIFY_WAIT_MS);timer.unref();
      this.entries.add(entry);this.bytes+=size;signal?.addEventListener('abort',abort,{once:true});
      void (async()=>{
        try {
          while(this.pending()) {
            if(controller.signal.aborted)return;
            if (!await this.verify(controller.signal)) {finish('denied');return;}
            if(Date.now()>=deadline){finish('retry');return;}
          }
          if(!controller.signal.aborted)finish(Date.now()>=deadline?'retry':undefined);
        } catch {finish('denied');}
      })();
    });
  }
}
