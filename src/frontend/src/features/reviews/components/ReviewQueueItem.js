import { h } from '../../../lib/react.js';
import { Badge, Button } from '../../../components/ui/index.js';

export function ReviewQueueItem({ item, processingId, onAction }) {
  const studentName = item.student || `Student ${item.studentId || ''}`;
  const hasReviewed = Boolean(
    item.decision || item.reviewStatus === 'confirmed' || item.reviewStatus === 'overturned',
  );
  const hasEvidence =
    item.evidence &&
    (Array.isArray(item.evidence) ? item.evidence.length > 0 : Boolean(item.evidence));
  const confirmBtnName = `Confirm ${studentName}`;
  const isConfirming = processingId === `${item.id}-${item.constraintCode || 'legacy'}-confirm`;
  const isOverturning = processingId === `${item.id}-${item.constraintCode || 'legacy'}-overturn`;

  return h(
    'li',
    {
      key: `${item.id}-${item.constraintCode || item.verdict}`,
      className: 'animate-fade-in',
      style: {
        padding: '16px 20px',
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
      },
    },
    h(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
        },
      },
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        h(
          'span',
          { style: { fontWeight: '800', fontSize: '16px', letterSpacing: '-0.01em' } },
          `${studentName}: ${item.verdict || 'PENDING'}`,
        ),
        item.constraintCode && h(Badge, { variant: 'info' }, `Rule ${item.constraintCode}`),
        item.deduction > 0 && h(Badge, { variant: 'danger' }, `-${item.deduction} pts`),
      ),
      h(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        hasReviewed
          ? h(
              Badge,
              {
                variant:
                  item.decision === 'confirm' || item.reviewStatus === 'confirmed'
                    ? 'success'
                    : 'warning',
                style: { fontWeight: '700', padding: '5px 12px' },
              },
              `Decision: ${(item.decision || item.reviewStatus || '').toUpperCase()}`,
            )
          : h(
              Badge,
              { variant: 'warning', style: { fontWeight: '600', padding: '4px 10px' } },
              'Chờ xét duyệt',
            ),
      ),
    ),
    item.reason === 'lab_call_cap' && h('p', { role: 'note' }, 'Đã đạt hạn mức gọi model của lab.'),
    hasReviewed &&
      (item.reviewedBy || item.reviewedAt) &&
      h(
        'div',
        {
          style: {
            fontSize: '12px',
            color: '#475569',
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            padding: '6px 10px',
          },
        },
        `Lịch sử xét duyệt: ${item.decision === 'confirm' || item.reviewStatus === 'confirmed' ? 'Xác nhận vi phạm' : 'Bác bỏ (Overturn)'}${
          item.reviewedBy ? ` bởi ${item.reviewedBy}` : ''
        }${item.reviewedAt ? ` • ${new Date(item.reviewedAt).toLocaleString('vi-VN')}` : ''}`,
      ),
    hasEvidence &&
      h(
        'div',
        {
          style: {
            padding: '12px 16px',
            backgroundColor: '#0b0f19',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderLeft: '4px solid #ef4444',
            fontFamily: 'var(--font-mono)',
            fontSize: '13.5px',
            color: '#e2e8f0',
            boxShadow: 'inset 0 1px 3px rgba(0, 0, 0, 0.4)',
          },
        },
        h(
          'div',
          {
            style: {
              color: '#94a3b8',
              fontSize: '12px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            },
          },
          h('span', null, 'Bằng chứng vi phạm phát hiện:'),
          h(
            'span',
            {
              style: {
                fontSize: '10px',
                color: '#10b981',
                background: 'rgba(16, 185, 129, 0.12)',
                padding: '2px 6px',
                borderRadius: '4px',
              },
            },
            'Phát hiện tự động',
          ),
        ),
        Array.isArray(item.evidence)
          ? h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
              item.evidence.map((ev, i) =>
                h(
                  'div',
                  { key: i, style: { display: 'flex', gap: '8px', alignItems: 'baseline' } },
                  ev.line &&
                    h(
                      'span',
                      { style: { color: '#ef4444', fontWeight: '700', fontSize: '12px' } },
                      `Dòng ${ev.line}:`,
                    ),
                  h(
                    'code',
                    { style: { color: '#fca5a5', fontSize: '13px' } },
                    ev.text || JSON.stringify(ev),
                  ),
                ),
              ),
            )
          : h(
              'div',
              { style: { whiteSpace: 'pre-wrap', lineHeight: '1.6', color: '#fca5a5' } },
              String(item.evidence),
            ),
      ),
    !hasReviewed &&
      h(
        'div',
        { style: { display: 'flex', gap: '10px', marginTop: '6px' } },
        h(
          Button,
          {
            variant: 'primary',
            size: 'sm',
            onClick: () => onAction(item, 'confirm'),
            loading: isConfirming,
            style: {
              fontWeight: '600',
              padding: '6px 16px',
            },
          },
          confirmBtnName,
        ),
        h(
          Button,
          {
            variant: 'outline',
            size: 'sm',
            onClick: () => onAction(item, 'overturn'),
            loading: isOverturning,
            style: {
              fontWeight: '600',
              padding: '6px 16px',
              color: '#dc2626',
              borderColor: '#fecaca',
            },
          },
          'Bỏ qua vi phạm (Overturn)',
        ),
      ),
  );
}
