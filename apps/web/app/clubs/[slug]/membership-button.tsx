'use client';

import { useTransition } from 'react';
import { setMembership } from '../../actions';
import { buttonClass, ghostButtonClass } from '@/components/ui';

export function MembershipButton({ slug, member }: { slug: string; member: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={member ? ghostButtonClass : buttonClass}
      onClick={() => start(() => setMembership(slug, !member))}
    >
      {member ? 'Quitter le club' : 'Rejoindre le club'}
    </button>
  );
}
