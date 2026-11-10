import type { ReactNode } from 'react';
import { cap, initials } from '@/lib/format';
import type { IconName, Status } from '@/lib/types';
import { Icon } from './Icon';

export type Option = readonly [value: string, label: string];

export function Select({ label, value, options, onChange, disabled }: {
  label: string; value: string; options: readonly Option[]; onChange: (v: string) => void; disabled?: boolean;
}) {
  return (
    <label className="sel">
      <span>{label}</span>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export function Avatar({ name, big }: { name: string | null; big?: boolean }) {
  return (
    <span className={`av${name ? '' : ' none'}${big ? ' big' : ''}`} title={name ?? 'Unassigned'}>
      {name ? initials(name) : '?'}
    </span>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`bd st ${status}`}><i className="dot" />{cap(status)}</span>;
}

export function EmptyState({ icon, title, description, actionLabel, onAction, children }: {
  icon: IconName; title: string; description: string; actionLabel?: string; onAction?: () => void; children?: ReactNode;
}) {
  return (
    <div className="state">
      <Icon name={icon} size={26} />
      <h3>{title}</h3>
      <p>{description}</p>
      {actionLabel && onAction && <button className="btn" onClick={onAction}>{actionLabel}</button>}
      {children}
    </div>
  );
}
