import { h } from '../../../lib/react.js';
import { Card, Button, Badge } from '../../../components/ui/index.js';

function TabIcon({ path, active }) {
  return h(
    'svg',
    {
      width: 15,
      height: 15,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      style: { opacity: active ? 1 : 0.7 },
    },
    h('path', { d: path }),
  );
}

export function TeacherLabDetailHeader({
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
  studentCount,
  queueCount,
}) {
  return h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '16px' } },
    // Header & Navigation Bar
    h(
      Card,
      {
        style: {
          padding: '20px 24px',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
        },
      },
      h(
        'div',
        {
          style: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          },
        },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: '12px' } },
          h(
            Button,
            {
              id: 'teacher-lab-back-btn',
              variant: 'outline',
              onClick: onBack,
              style: { padding: '6px 12px', fontSize: '13px' },
            },
            `← Lớp: ${classroom?.name || 'Lớp học'}`,
          ),
          h(
            'div',
            null,
            h(
              'h2',
              { style: { fontSize: '18px', fontWeight: '800', color: '#0f172a', margin: 0 } },
              labDetails?.title || `Lab #${labId}`,
            ),
            h(
              'div',
              { style: { fontSize: '12.5px', color: '#64748b', marginTop: '2px' } },
              `Mã bài: #${labId} • ${classroom?.name || 'Classroom'}`,
            ),
          ),
          h(
            Badge,
            { variant: isPublished ? 'success' : 'warning' },
            isPublished ? '✓ Đã công bố' : 'Bản nháp',
          ),
          labDetails?.deadlineAt &&
            h(
              Badge,
              {
                variant: new Date(labDetails.deadlineAt) <= new Date() ? 'danger' : 'info',
                style: { fontSize: '11.5px', fontWeight: '600' },
              },
              `⏰ Hạn nộp: ${new Date(labDetails.deadlineAt).toLocaleString('vi-VN')}${
                new Date(labDetails.deadlineAt) <= new Date() ? ' (Đã quá hạn)' : ''
              }`,
            ),
        ),
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: '10px' } },
          h(
            Button,
            {
              variant: 'outline',
              onClick: () => setIsEditing((prev) => !prev),
              style: { fontSize: '13px', padding: '7px 14px' },
            },
            isEditing ? 'Hủy sửa' : 'Sửa đề bài',
          ),
          !isPublished &&
            h(
              Button,
              {
                id: 'publish',
                'aria-label': 'Publish grades',
                variant: 'primary',
                onClick: handlePublish,
                disabled: publishing,
                style: { fontSize: '13px', padding: '7px 16px', fontWeight: '700' },
              },
              publishing ? 'Đang công bố...' : 'Publish grades',
            ),
        ),
      ),
    ),

    // Tabs Header
    h(
      'div',
      {
        style: {
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: '2px',
        },
      },
      [
        {
          key: 'grades',
          label: 'Bảng điểm lớp học',
          count: studentCount,
          icon: 'M3 3v18h18M18 17V9M13 17V5M8 17v-3',
        },
        {
          key: 'statement',
          label: 'Đề bài & Ràng buộc',
          icon: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
        },
        {
          key: 'queue',
          label: 'Hàng đợi xét duyệt',
          count: queueCount,
          icon: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
        },
        {
          key: 'appeals',
          id: 'lab-appeals-tab-btn',
          label: 'Phúc khảo (Appeals)',
          icon: 'M12 3v18M3 12h18',
        },
      ].map((tab) =>
        h(
          'button',
          {
            key: tab.key,
            id: tab.id || `teacher-lab-tab-${tab.key}`,
            type: 'button',
            onClick: () => setActiveTab(tab.key),
            style: {
              padding: '10px 16px',
              fontSize: '14px',
              fontWeight: activeTab === tab.key ? '600' : '500',
              color: activeTab === tab.key ? '#2563eb' : '#64748b',
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: activeTab === tab.key ? '2px solid #2563eb' : '2px solid transparent',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '-1px',
            },
          },
          h(TabIcon, { path: tab.icon, active: activeTab === tab.key }),
          tab.label,
          tab.count !== undefined &&
            h(
              'span',
              {
                style: {
                  fontSize: '11px',
                  fontWeight: '600',
                  padding: '1px 7px',
                  borderRadius: '9999px',
                  backgroundColor: activeTab === tab.key ? '#eff6ff' : '#f1f5f9',
                  color: activeTab === tab.key ? '#2563eb' : '#64748b',
                },
              },
              tab.count,
            ),
        ),
      ),
    ),
  );
}
