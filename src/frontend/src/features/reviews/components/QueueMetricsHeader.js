import { h } from '../../../lib/react.js';

export function QueueMetricsHeader({ queue, pendingCount, violationsCount, reviewedCount }) {
  const cardStyle = {
    padding: '14px 16px',
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
  };
  const labelStyle = {
    fontSize: '11px',
    color: '#64748b',
    fontWeight: '600',
    letterSpacing: '0.04em',
  };

  return h(
    'div',
    {
      style: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: '12px',
        marginBottom: '18px',
      },
    },
    h(
      'div',
      { style: cardStyle },
      h('div', { style: labelStyle }, 'TỔNG SỐ BÀI'),
      h(
        'div',
        { style: { fontSize: '22px', fontWeight: '700', color: '#0f172a', marginTop: '4px' } },
        queue.length,
      ),
    ),
    h(
      'div',
      { style: cardStyle },
      h('div', { style: labelStyle }, 'CHỜ DUYỆT'),
      h(
        'div',
        { style: { fontSize: '22px', fontWeight: '700', color: '#2563eb', marginTop: '4px' } },
        pendingCount,
      ),
    ),
    h(
      'div',
      { style: cardStyle },
      h('div', { style: labelStyle }, 'VI PHẠM PHÁT HIỆN'),
      h(
        'div',
        { style: { fontSize: '22px', fontWeight: '700', color: '#dc2626', marginTop: '4px' } },
        violationsCount,
      ),
    ),
    h(
      'div',
      { style: cardStyle },
      h('div', { style: labelStyle }, 'ĐÃ DUYỆT'),
      h(
        'div',
        { style: { fontSize: '22px', fontWeight: '700', color: '#059669', marginTop: '4px' } },
        reviewedCount,
      ),
    ),
  );
}
