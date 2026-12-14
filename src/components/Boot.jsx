import { useBoot } from '../hooks/hooks.js';
import { PageSkeleton } from './Skeleton.jsx';

export default function Boot({ kind = 'list', children }) {
  const loading = useBoot();
  return loading ? <PageSkeleton kind={kind} /> : children;
}
