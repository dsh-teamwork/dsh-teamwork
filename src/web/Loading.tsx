import { Card, Skeleton } from '@dsh-teamwork/ui';
import { useT } from './messages.js';

/** Content-shaped placeholders; never replace already loaded content during refresh. */
export function RowsSkeleton({ count = 3 }: { count?: number }) {
  const t = useT();
  return <div className="twui-loading-rows" role="status" aria-label={t('load.pending')} aria-busy="true">
    {Array.from({ length: count }, (_, i) => <div className="twui-loading-row" key={i} aria-hidden="true">
      <Skeleton width={32} height={32} />
      <div><Skeleton width={`${65 - i % 3 * 10}%`} height={15} /><Skeleton width="80%" height={12} /></div>
    </div>)}
  </div>;
}

export function DocumentSkeleton() {
  const t = useT();
  return <div className="twui-loading-document" role="status" aria-label={t('load.pending')} aria-busy="true">
    <div aria-hidden="true" className="twui-stack">
      <Skeleton width="55%" height={26} /><Skeleton width="30%" height={12} />
      <div className="twui-stack" style={{ gap: 10, paddingTop: 16 }}>
        {[100, 94, 98, 72, 0, 100, 96, 84].map((width, i) => width ? <Skeleton key={i} width={`${width}%`} height={14} /> : <div key={i} style={{ height: 16 }} />)}
      </div>
    </div>
  </div>;
}

export function TeamIdentitySkeleton() {
  return <div className="twui-loading-team" aria-hidden="true">
    <Skeleton width={30} height={30} />
    <div><Skeleton width="55%" height={14} /><Skeleton width="75%" height={12} /></div>
  </div>;
}

export function NavItemsSkeleton({ count = 5 }: { count?: number }) {
  return <div className="twui-loading-nav-items" aria-hidden="true">
    {Array.from({ length: count }, (_, i) => <Skeleton key={i} width={`${82 - i % 3 * 12}%`} height={16} />)}
  </div>;
}

export function CardsSkeleton() {
  const t = useT();
  return <div className="twui-artifact-grid" role="status" aria-label={t('load.pending')} aria-busy="true">
    {[0, 1, 2].map(i => <Card key={i}><div aria-hidden="true" className="twui-stack"><Skeleton height={130} /><Skeleton width="65%" height={16} /><Skeleton width="45%" height={12} /></div></Card>)}
  </div>;
}
