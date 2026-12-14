export function Skeleton({ w = '100%', h = '1rem', r, className = '', style }) {
  return <span className={'skeleton ' + className} style={{ width: w, height: h, borderRadius: r, ...style }} aria-hidden="true" />;
}
export function SkeletonRows({ rows = 5 }) {
  return (
    <div className="list" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div className="row" key={i}>
          <Skeleton w="36px" h="36px" r="50%" />
          <div className="grow stack" style={{ '--gap': '6px' }}>
            <Skeleton w="40%" h=".9rem" />
            <Skeleton w="65%" h=".7rem" />
          </div>
          <Skeleton w="48px" h=".9rem" />
        </div>
      ))}
    </div>
  );
}
export function SkeletonCard({ h = '7rem' }) {
  return (
    <div className="card" aria-busy="true" aria-label="Loading">
      <Skeleton w="35%" h=".8rem" />
      <Skeleton h={h} style={{ marginTop: '1rem' }} />
    </div>
  );
}
// kind: 'convert' | 'list' | 'cards'
export function PageSkeleton({ kind = 'list' }) {
  return (
    <div className="stack" role="status" aria-label="Loading page">
      <div className="stack" style={{ '--gap': '8px', marginBottom: '0.5rem' }}>
        <Skeleton w="45%" h="1.9rem" />
        <Skeleton w="30%" h=".8rem" />
      </div>
      {kind === 'convert' && (<><SkeletonCard h="9rem" /><SkeletonCard h="5rem" /><SkeletonCard h="7rem" /></>)}
      {kind === 'list' && (<><Skeleton h="3rem" r="1rem" /><SkeletonRows rows={6} /></>)}
      {kind === 'cards' && (<><SkeletonCard /><SkeletonCard /><SkeletonCard /></>)}
    </div>
  );
}
