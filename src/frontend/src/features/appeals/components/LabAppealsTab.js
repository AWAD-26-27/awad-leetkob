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
    if (submittingId !== null) return;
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

  // Group appeals by submissionId
  const groupsMap = new Map();
  for (const a of appeals) {
    const key = a.submissionId;
    if (!groupsMap.has(key)) {
      groupsMap.set(key, {
        submissionId: a.submissionId,
        studentName: a.studentName || a.studentUsername || `Student #${a.studentId}`,
        studentUsername: a.studentUsername || null,
        items: [],
      });
    }
    groupsMap.get(key).items.push(a);
  }
  const submissionGroups = Array.from(groupsMap.values());

  return h(
    'div',
    { id: 'lab-appeals-list', style: { display: 'flex', flexDirection: 'column', gap: '16px' } },
    submissionGroups.map((group) => {
      const pendingInGroup = group.items.filter((x) => x.status === 'pending').length;
      return h(
        'div',
        {
          key: `sub-${group.submissionId}`,
          style: {
            border: '1px solid #cbd5e1',
            borderRadius: '10px',
            backgroundColor: '#f8fafc',
            overflow: 'hidden',
          },
        },
        // Submission Group Header
        h(
          'div',
          {
            style: {
              padding: '12px 16px',
              backgroundColor: '#f1f5f9',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
            },
          },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
            h(
              'span',
              { style: { fontWeight: '700', fontSize: '14px', color: '#0f172a' } },
              `Bài nộp #${group.submissionId}`,
            ),
            h(
              'span',
              { style: { fontSize: '13px', color: '#334155', fontWeight: '600' } },
              group.studentUsername
                ? `${group.studentName} (@${group.studentUsername})`
                : group.studentName,
            ),
            h(
              'span',
              { style: { fontSize: '12px', color: '#64748b' } },
              `· ${group.items.length} yêu cầu phúc khảo`,
            ),
          ),
          pendingInGroup > 0
            ? h(Badge, { variant: 'warning' }, `${pendingInGroup} chờ duyệt`)
            : h(Badge, { variant: 'success' }, 'Đã xử lý xong'),
        ),
        // Appeals inside this submission
        h(
          'div',
          { style: { padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' } },
          group.items.map((a) => {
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
                  `Phúc khảo #${a.id} · Khoản trừ #${a.deductionId}`,
                  a.constraintCode && ` · Rule ${a.constraintCode}`,
                  a.deduction !== undefined && ` (-${a.deduction}đ)`,
                ),
                h(Badge, { variant: statusVariant }, a.status.toUpperCase()),
              ),
              a.constraintText &&
                h(
                  'div',
                  { style: { fontSize: '12.5px', color: '#64748b' } },
                  h('strong', null, 'Ràng buộc: '),
                  a.constraintText,
                ),
              h(
                'div',
                { style: { fontSize: '13px', color: '#334155' } },
                h('strong', null, 'Lý do sinh viên: '),
                a.reason,
              ),
              a.createdAt &&
                h(
                  'div',
                  { style: { fontSize: '12px', color: '#94a3b8' } },
                  `Gửi lúc: ${formatTime(a.createdAt)}`,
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
                  a.decidedBy && ` (bởi #${a.decidedBy}`,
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
                      disabled: submittingId === a.id,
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
                      disabled: submittingId === a.id,
                      onClick: () => handleDecision(a.id, 'rejected'),
                    },
                    '✕ Từ chối',
                  ),
                ),
            );
          }),
        ),
      );
    }),
  );
}
