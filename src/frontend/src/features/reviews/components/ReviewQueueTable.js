import { h, useState } from '../../../lib/react.js';
import { useUrlTab } from '../../../lib/useUrlTab.js';
import { Card } from '../../../components/ui/index.js';
import { EmptyState } from '../../../components/feedback/index.js';
import { useToast } from '../../../providers/ToastProvider.js';
import { QueueMetricsHeader } from './QueueMetricsHeader.js';
import { ReviewQueueItem } from './ReviewQueueItem.js';

export function ReviewQueueTable({ queue = [], onReview, setE2eStatusText }) {
  const { toast } = useToast();
  const [processingId, setProcessingId] = useState(null);
  const [activeSubTab, switchSubTab] = useUrlTab('reviewTab', 'queue', ['queue', 'history']);
  const [selectedSubId, setSelectedSubId] = useState(null);

  const handleAction = async (item, decision) => {
    const actionKey = `${item.id}-${item.constraintCode || 'legacy'}-${decision}`;
    setProcessingId(actionKey);
    try {
      if (onReview) {
        await onReview(item.id, item.constraintCode, decision);
      }
      const reviewedMsg = `Reviewed submission ${item.id}`;
      toast.success(reviewedMsg);
      if (setE2eStatusText) setE2eStatusText(reviewedMsg);
    } catch (err) {
      const errMsg = err.detail || err.message || 'Review action failed';
      toast.error(errMsg);
      if (setE2eStatusText) setE2eStatusText(errMsg);
    } finally {
      setProcessingId(null);
    }
  };

  const pendingItems = queue.filter(
    (i) => !i.decision && i.reviewStatus !== 'confirmed' && i.reviewStatus !== 'overturned',
  );
  const historyItems = queue.filter(
    (i) => i.decision || i.reviewStatus === 'confirmed' || i.reviewStatus === 'overturned',
  );
  const pendingCount = pendingItems.length;
  const violationsCount = queue.filter((i) => i.verdict === 'violation').length;
  const reviewedCount = historyItems.length;
  const visibleItems = activeSubTab === 'queue' ? pendingItems : historyItems;

  const groupedMap = new Map();
  for (const item of visibleItems) {
    const key = item.submissionId || item.id;
    if (!groupedMap.has(key)) {
      groupedMap.set(key, {
        submissionId: key,
        student: item.student || `Student ${item.studentId || ''}`,
        items: [],
      });
    }
    groupedMap.get(key).items.push(item);
  }
  const groups = Array.from(groupedMap.values());
  const activeGroup = groups.find((g) => g.submissionId === selectedSubId) || null;

  return h(
    Card,
    { title: 'Hàng Đợi & Lịch Sử Xét Duyệt' },
    h(QueueMetricsHeader, {
      queue,
      pendingCount,
      violationsCount,
      reviewedCount,
    }),
    h(
      'div',
      {
        style: {
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid #e2e8f0',
          marginBottom: '16px',
        },
      },
      h(
        'button',
        {
          type: 'button',
          onClick: () => {
            switchSubTab('queue');
            setSelectedSubId(null);
          },
          style: {
            padding: '10px 16px',
            border: 'none',
            borderBottom: activeSubTab === 'queue' ? '2px solid #2563eb' : '2px solid transparent',
            backgroundColor: 'transparent',
            color: activeSubTab === 'queue' ? '#2563eb' : '#64748b',
            fontWeight: activeSubTab === 'queue' ? '700' : '500',
            fontSize: '14px',
            cursor: 'pointer',
          },
        },
        `Review Queue (${pendingCount})`,
      ),
      h(
        'button',
        {
          type: 'button',
          onClick: () => {
            switchSubTab('history');
            setSelectedSubId(null);
          },
          style: {
            padding: '10px 16px',
            border: 'none',
            borderBottom:
              activeSubTab === 'history' ? '2px solid #2563eb' : '2px solid transparent',
            backgroundColor: 'transparent',
            color: activeSubTab === 'history' ? '#2563eb' : '#64748b',
            fontWeight: activeSubTab === 'history' ? '700' : '500',
            fontSize: '14px',
            cursor: 'pointer',
          },
        },
        `Review History (${reviewedCount})`,
      ),
    ),
    groups.length === 0
      ? h(EmptyState, {
          title:
            activeSubTab === 'queue' ? 'Không còn bài chờ xét duyệt' : 'Chưa có lịch sử xét duyệt',
          description:
            activeSubTab === 'queue'
              ? 'Tất cả bài nộp trong hàng đợi đã được xét duyệt xong.'
              : 'Các bài đã được xác nhận hoặc bác bỏ sẽ xuất hiện tại đây.',
        })
      : h(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            },
          },
          groups.map((group) => {
            const violationCnt = group.items.filter((i) => i.verdict === 'violation').length;
            const totalDeduction = group.items.reduce(
              (sum, i) => sum + (i.verdict === 'violation' ? Number(i.deduction || 0) : 0),
              0,
            );
            return h(
              'button',
              {
                key: group.submissionId,
                type: 'button',
                onClick: () => setSelectedSubId(group.submissionId),
                style: {
                  width: '100%',
                  textAlign: 'left',
                  padding: '14px 18px',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  transition: 'all 0.15s ease',
                  boxShadow: '0 1px 2px rgba(0, 0, 0, 0.03)',
                },
              },
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' } },
                h(
                  'span',
                  {
                    style: {
                      fontWeight: '700',
                      fontSize: '14.5px',
                      color: '#0f172a',
                    },
                  },
                  `${group.student}`,
                ),
                h(
                  'span',
                  {
                    style: {
                      fontSize: '12.5px',
                      color: '#64748b',
                      fontWeight: '600',
                    },
                  },
                  `Bài nộp #${group.submissionId}`,
                ),
                h(
                  'span',
                  {
                    style: {
                      fontSize: '12px',
                      color: '#475569',
                      backgroundColor: '#f1f5f9',
                      padding: '2px 8px',
                      borderRadius: '999px',
                    },
                  },
                  `${group.items.length} mục đánh giá`,
                ),
                violationCnt > 0 &&
                  h(
                    'span',
                    {
                      style: {
                        fontSize: '12px',
                        color: '#dc2626',
                        backgroundColor: '#fef2f2',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontWeight: '600',
                      },
                    },
                    `${violationCnt} vi phạm${totalDeduction > 0 ? ` (-${totalDeduction} pts)` : ''}`,
                  ),
              ),
              h(
                'span',
                {
                  style: {
                    fontSize: '13px',
                    fontWeight: '600',
                    color: '#2563eb',
                    whiteSpace: 'nowrap',
                  },
                },
                'Xem chi tiết →',
              ),
            );
          }),
        ),
    activeGroup &&
      h(
        'div',
        {
          onClick: () => setSelectedSubId(null),
          style: {
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          },
        },
        h(
          'div',
          {
            onClick: (e) => e.stopPropagation(),
            style: {
              width: '100%',
              maxWidth: '760px',
              maxHeight: '85vh',
              backgroundColor: '#f8fafc',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15)',
            },
          },
          h(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 20px',
                backgroundColor: '#ffffff',
                borderBottom: '1px solid #e2e8f0',
              },
            },
            h(
              'div',
              null,
              h(
                'div',
                { style: { fontSize: '16px', fontWeight: '700', color: '#0f172a' } },
                `Chi tiết đánh giá: ${activeGroup.student}`,
              ),
              h(
                'div',
                { style: { fontSize: '12.5px', color: '#64748b', marginTop: '2px' } },
                `Bài nộp #${activeGroup.submissionId} • ${activeGroup.items.length} mục đánh giá`,
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => setSelectedSubId(null),
                style: {
                  padding: '6px 14px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                },
              },
              'Đóng',
            ),
          ),
          h(
            'div',
            {
              style: {
                padding: '16px 20px',
                overflowY: 'auto',
                flex: 1,
              },
            },
            h(
              'ul',
              {
                id: 'queue',
                style: {
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                },
              },
              activeGroup.items.map((item) =>
                h(ReviewQueueItem, {
                  key: `${item.id}-${item.constraintCode || item.verdict}`,
                  item,
                  processingId,
                  onAction: handleAction,
                }),
              ),
            ),
          ),
        ),
      ),
  );
}
