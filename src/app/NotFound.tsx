import { SearchX } from 'lucide-react';
import { ButtonLink, Empty } from '../ui';

export function NotFound({ what = 'page', back = 'clients' }: { what?: string; back?: string }) {
  return <div className="card"><Empty icon={<SearchX size={20} />} title={`This ${what} doesn’t exist`} action={<ButtonLink to={back} variant="primary">Go back</ButtonLink>}>
    It may have been removed, or the link belongs to another organization or demo scenario.
  </Empty></div>;
}
