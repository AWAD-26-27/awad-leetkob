import { h, useState, useEffect } from '../../../lib/react.js';
import { useUrlTab } from '../../../lib/useUrlTab.js';
import { LabClassGradesTable } from './LabClassGradesTable.js';
import { LabStatementAndRules } from './LabStatementAndRules.js';
import { TeacherLabEditCard } from './TeacherLabEditCard.js';
import { TeacherLabDetailHeader } from './TeacherLabDetailHeader.js';
import { ReviewQueueTable } from '../../reviews/components/ReviewQueueTable.js';
import { LabAppealsTab } from '../../appeals/components/LabAppealsTab.js';
import { fetchLabGrades } from '../api/index.js';
import { publishLab, updateLab } from '../../labs/api/index.js';
import { useToast } from '../../../providers/ToastProvider.js';

export function TeacherLabDetailPage({
  labId,
  classroom,
  labDetails,
  queue = [],
  onBack,
  onReview,
  onLabUpdated,
  setE2eStatusText,
}) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useUrlTab('tab', 'grades', [
    'grades',
    'statement',
    'queue',
    'appeals',
  ]);
  const [gradesData, setGradesData] = useState(null);
  const [loadingGrades, setLoadingGrades] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editStatement, setEditStatement] = useState('');

  // Automatically switch to queue tab when pending items need review
  useEffect(() => {
    if (
      queue?.some(
        (q) => !q.decision && q.reviewStatus !== 'confirmed' && q.reviewStatus !== 'overturned',
      )
    ) {
      setActiveTab('queue');
    }
  }, [queue]);

  const loadGrades = async () => {
    if (!labId) return;
    setLoadingGrades(true);
    try {
      const res = await fetchLabGrades(labId);
      setGradesData(res);
    } catch {
      toast.error('Không thể tải bảng điểm của lớp');
    } finally {
      setLoadingGrades(false);
    }
  };

  useEffect(() => {
    loadGrades();
    if (labDetails) {
      setEditTitle(labDetails.title || '');
      setEditStatement(labDetails.statement || '');
    }
  }, [labId, labDetails?.id]);

  const getPendingReviewCount = () =>
    (queue || []).filter(
      (item) => item.reviewStatus === 'pending' || (!item.reviewStatus && !item.decision),
    ).length;

  const handlePublish = async () => {
    if (!labId) return;
    const pendingCount = getPendingReviewCount();
    if (pendingCount > 0) {
      const msg = `Không thể công bố điểm: còn ${pendingCount} bài nộp đang chờ xét duyệt.`;
      toast.error(msg);
      if (setE2eStatusText) setE2eStatusText(msg);
      return;
    }
    setShowPublishConfirm(true);
  };

  const confirmPublish = async () => {
    if (!labId) return;
    setShowPublishConfirm(false);
    setPublishing(true);
    try {
      const res = await publishLab(labId);
      toast.success('Đã công bố điểm cho toàn thể sinh viên!');
      if (setE2eStatusText) setE2eStatusText(`Published at ${res.publishedAt}`);
      if (onLabUpdated) onLabUpdated();
      loadGrades();
    } catch (err) {
      toast.error(err.detail || err.message || 'Không thể công bố điểm (còn bài nộp chờ duyệt)');
    } finally {
      setPublishing(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editTitle.trim() || !editStatement.trim()) return;
    try {
      await updateLab(labId, { title: editTitle.trim(), statement: editStatement.trim() });
      toast.success('Đã cập nhật bài thực hành thành công!');
      setIsEditing(false);
      if (onLabUpdated) onLabUpdated();
    } catch (err) {
      toast.error(err.detail || err.message || 'Không thể cập nhật bài lab');
    }
  };

  const isPublished = Boolean(labDetails?.publishedAt || gradesData?.publishedAt);

  return h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '20px' } },
    h(TeacherLabDetailHeader, {
      labId,
      classroom,
      labDetails,
      isPublished,
      isEditing,
      setIsEditing,
      publishing,
      handlePublish,
      onBack,
      activeTab,
      setActiveTab,
      studentCount: gradesData?.students?.length,
      queueCount: queue?.length,
    }),

    // Edit lab inline form
    isEditing &&
      h(TeacherLabEditCard, {
        editTitle,
        setEditTitle,
        editStatement,
        setEditStatement,
        onCancel: () => setIsEditing(false),
        onSave: handleSaveEdit,
      }),

    // Tab Contents
    activeTab === 'grades' &&
      h(LabClassGradesTable, { students: gradesData?.students || [], loading: loadingGrades }),

    activeTab === 'statement' && h(LabStatementAndRules, { lab: labDetails }),

    activeTab === 'queue' &&
      h(ReviewQueueTable, {
        queue,
        onReview: async (subId, code, decision) => {
          if (onReview) await onReview(subId, code, decision);
          loadGrades();
        },
        setE2eStatusText,
      }),

    activeTab === 'appeals' &&
      h(LabAppealsTab, {
        labId,
        onDecision: () => {
          loadGrades();
          if (onLabUpdated) onLabUpdated();
        },
      }),

    showPublishConfirm &&
      h(
        'div',
        {
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': 'Xác nhận công bố điểm',
          style: {
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          },
        },
        h(
          'div',
          {
            style: {
              backgroundColor: '#fff',
              borderRadius: '12px',
              padding: '24px',
              maxWidth: '420px',
              width: '90%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            },
          },
          h(
            'h3',
            { style: { margin: 0, fontSize: '18px', fontWeight: '700' } },
            'Xác nhận công bố điểm',
          ),
          h(
            'p',
            { style: { margin: 0, fontSize: '14px', color: '#475569', lineHeight: '1.5' } },
            'Tất cả các mục review đã hoàn tất. Bạn có chắc chắn muốn công bố điểm cho toàn bộ sinh viên trong lớp không?',
          ),
          h(
            'div',
            { style: { display: 'flex', justifyContent: 'flex-end', gap: '10px' } },
            h(
              'button',
              {
                type: 'button',
                onClick: () => setShowPublishConfirm(false),
                style: {
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#fff',
                  cursor: 'pointer',
                  fontWeight: '600',
                },
              },
              'Hủy',
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: confirmPublish,
                style: {
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#2563eb',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: '700',
                },
              },
              'Xác nhận công bố',
            ),
          ),
        ),
      ),
  );
}
