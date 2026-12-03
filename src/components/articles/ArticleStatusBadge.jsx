import React from 'react';
import { STATUS_LABELS } from './articleTypes';

export default function ArticleStatusBadge({ status }) {
  const meta = STATUS_LABELS[status] || STATUS_LABELS.draft;
  return (
    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${meta.className}`}>
      {meta.label}
    </span>
  );
}