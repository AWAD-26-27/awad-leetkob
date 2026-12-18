import { h, useState, useEffect } from '../../../lib/react.js';
import { Badge, Button, Input } from '../../../components/ui/index.js';
import { Callout, EmptyState } from '../../../components/feedback/index.js';
import { getLabAppeals, decideAppeal } from '../api/index.js';
import { useToast } from '../../../providers/ToastProvider.js';
import { formatTime } from '../../../utils/formatTime.js';

export function LabAppealsTab({ labId, onDecision }) {
  const { toast } = useToast();
  const [appeals, setAppeals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reasons, setReasons] = useState({});
  const [submittingId, setSubmittingId] = useState(null);

  const loadAppeals = async () => {
    if (!labId) return;
    setLoading(true);
    try {
      const data = await getLabAppeals(labId);
      setAppeals(Array.isArray(data) ? data : data?.appeals || []);
    } catch (err) {
      toast.error(err.detail || err.message || 'Không thể tải danh sách phúc khảo');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppeals();
  }, [labId]);

  const handleDecision = async (appealId, outcome) => {
    const reason = (reasons[appealId] || '').trim();
    if (!reason) {
      toast.error('Vui lòng nhập lý do quyết định');
      return;
    }
    setSubmittingId(appealId);
    try {
      await decideAppeal(appealId, { outcome, reason });
      toast.success(outcome === 'accepted' ? 'Đã chấp nhận phúc khảo' : 'Đã từ chối phúc khảo');
      setReasons((prev) => ({ ...prev, [appealId]: '' }));
      await loadAppeals();
      if (onDecision) onDecision();
    } catch (err) {
      toast.error(err.detail || err.message || 'Không thể xử lý phúc khảo');
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading && appeals.length === 0) {
    return h(Callout, { type: 'info' }, 'Đang tải danh sách phúc khảo...');
  }

  if (appeals.length === 0) {
    return h(EmptyState, {
      id: 'lab-appeals-empty-state',
      title: 'Chưa có yêu cầu phúc khảo',
      description: 'Sinh viên có thể gửi phúc khảo trong vòng 7 ngày sau khi công bố điểm.',
    });
  }

  return h(
    'div',
    { id: 'lab-appeals-list', style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
    appeals.map((a) => {
      const isPending = a.status === 'pending';
      const statusVariant =
        a.status === 'accepted' ? 'success' : a.status === 'rejected' ? 'danger' : 'warning';

      return h(
        'div',
        {
          key: a.id,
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
            `Phúc khảo #${a.id} · Bài nộp #${a.submissionId} · Khoản trừ #${a.deductionId}`,
          ),
          h(Badge, { variant: statusVariant }, a.status.toUpperCase()),
        ),
        h(
          'div',
          { style: { fontSize: '13px', color: '#334155' } },
          h('strong', null, 'Lý do sinh viên: '),
          a.reason,
        ),
        a.decisionReason &&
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
            a.decisionReason,
            a.decidedBy && ` (bởi ${a.decidedBy}`,
            a.decidedAt && ` lúc ${formatTime(a.decidedAt)}`,
            a.decidedBy && ')',
            a.oldScore !== undefined &&
              a.newScore !== undefined &&
              ` · Điểm: ${a.oldScore} → ${a.newScore}`,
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
                placeholder: 'Nhập lý do chấp nhận hoặc từ chối...',
                value: reasons[a.id] || '',
                onChange: (e) => setReasons((prev) => ({ ...prev, [a.id]: e.target.value })),
              }),
            ),
            h(
              Button,
              {
                size: 'sm',
                variant: 'primary',
                loading: submittingId === a.id,
                onClick: () => handleDecision(a.id, 'accepted'),
              },
              '✓ Chấp nhận',
            ),
            h(
              Button,
              {
                size: 'sm',
                variant: 'danger',
                loading: submittingId === a.id,
                onClick: () => handleDecision(a.id, 'rejected'),
              },
              '✕ Từ chối',
            ),
          ),
      );
    }),
  );
}
