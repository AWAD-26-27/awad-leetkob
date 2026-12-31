import { h } from '../../../lib/react.js';
import { Badge, Button, Input } from '../../../components/ui/index.js';
import { formatTime } from '../../../utils/formatTime.js';

export function LabAppealCard({ appeal, reason, submitting, onReasonChange, onDecision }) {
  const isPending = appeal.status === 'pending';
  const statusVariant =
    appeal.status === 'accepted' ? 'success' : appeal.status === 'rejected' ? 'danger' : 'warning';

  return h(
    'div',
    {
      style: {
        padding: '14px 16px',
        border: '1px solid #e2e8f0',
        borderRadius: '8px',
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      },
    },
    h(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
        },
      },
      h(
        'div',
        { style: { fontWeight: '600', fontSize: '13.5px', color: '#0f172a' } },
        `Phúc khảo #${appeal.id} · Khoản trừ #${appeal.deductionId}`,
        appeal.constraintCode && ` · Rule ${appeal.constraintCode}`,
        appeal.deduction !== undefined && ` (-${appeal.deduction}đ)`,
      ),
      h(Badge, { variant: statusVariant }, appeal.status.toUpperCase()),
    ),
    appeal.constraintText &&
      h(
        'div',
        { style: { fontSize: '12.5px', color: '#64748b' } },
        h('strong', null, 'Ràng buộc: '),
        appeal.constraintText,
      ),
    h(
      'div',
      { style: { fontSize: '13px', color: '#334155' } },
      h('strong', null, 'Lý do sinh viên: '),
      appeal.reason,
    ),
    appeal.createdAt &&
      h(
        'div',
        { style: { fontSize: '12px', color: '#94a3b8' } },
        `Gửi lúc: ${formatTime(appeal.createdAt)}`,
      ),
    appeal.decisionReason &&
      h(
        'div',
        {
          style: {
            fontSize: '12.5px',
            color: '#475569',
            backgroundColor: '#f8fafc',
            padding: '8px 10px',
            borderRadius: '6px',
          },
        },
        h('strong', null, 'Quyết định: '),
        appeal.decisionReason,
        appeal.decidedBy && ` (bởi #${appeal.decidedBy}`,
        appeal.decidedAt && ` lúc ${formatTime(appeal.decidedAt)}`,
        appeal.decidedBy && ')',
        appeal.oldScore !== undefined &&
          appeal.newScore !== undefined &&
          ` · Điểm: ${appeal.oldScore} → ${appeal.newScore}`,
      ),
    isPending &&
      h(
        'div',
        {
          style: {
            display: 'flex',
            gap: '8px',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            marginTop: '4px',
          },
        },
        h(
          'div',
          { style: { flex: '1 1 240px' } },
          h(Input, {
            id: `appeal-decision-reason-${appeal.id}`,
            'aria-label': `Lý do quyết định phúc khảo #${appeal.id}`,
            placeholder: 'Nhập lý do chấp nhận hoặc từ chối...',
            value: reason,
            onInput: (event) => onReasonChange(event.target.value),
          }),
        ),
        h(
          Button,
          {
            size: 'sm',
            variant: 'primary',
            loading: submitting,
            disabled: submitting,
            onClick: () => onDecision('accepted'),
          },
          '✓ Chấp nhận',
        ),
        h(
          Button,
          {
            size: 'sm',
            variant: 'danger',
            loading: submitting,
            disabled: submitting,
            onClick: () => onDecision('rejected'),
          },
          '✕ Từ chối',
        ),
      ),
  );
}
