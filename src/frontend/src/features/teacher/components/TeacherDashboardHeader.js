import { h } from '../../../lib/react.js';
import { Card } from '../../../components/ui/index.js';

export function TeacherDashboardHeader({ classCount = 0, totalStudents = 0, totalLabs = 0 }) {
  return h(
    Card,
    {
      style: {
        padding: '20px 24px',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        backgroundColor: '#ffffff',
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
          gap: '16px',
        },
      },
      h(
        'div',
        null,
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
          h(
            'h2',
            {
              style: {
                fontSize: '20px',
                fontWeight: '700',
                color: '#0f172a',
                letterSpacing: '-0.02em',
                margin: 0,
              },
            },
            'Lớp Học Phụ Trách',
          ),
          h(
            'span',
            {
              style: {
                fontSize: '11px',
                fontWeight: '600',
                padding: '2px 8px',
                borderRadius: '9999px',
                backgroundColor: '#f1f5f9',
                color: '#475569',
                border: '1px solid #e2e8f0',
              },
            },
            'Teacher',
          ),
        ),
        h(
          'div',
          { style: { fontSize: '13.5px', color: '#64748b', marginTop: '4px' } },
          'Chọn một lớp học để quản lý đề bài, đăng thông báo, kiểm tra bảng điểm và xét duyệt bài nộp.',
        ),
      ),
      h(
        'div',
        { style: { display: 'flex', gap: '12px' } },
        h(
          'div',
          {
            style: {
              textAlign: 'center',
              padding: '8px 16px',
              background: '#eff6ff',
              borderRadius: '8px',
              border: '1px solid #bfdbfe',
            },
          },
          h(
            'div',
            { style: { fontSize: '11px', fontWeight: '700', color: '#1e40af' } },
            'TỔNG SỐ LỚP',
          ),
          h(
            'div',
            { style: { fontSize: '18px', fontWeight: '800', color: '#1d4ed8' } },
            classCount,
          ),
        ),
        h(
          'div',
          {
            style: {
              textAlign: 'center',
              padding: '8px 16px',
              background: '#ecfdf5',
              borderRadius: '8px',
              border: '1px solid #a7f3d0',
            },
          },
          h(
            'div',
            { style: { fontSize: '11px', fontWeight: '700', color: '#065f46' } },
            'TỔNG SINH VIÊN',
          ),
          h(
            'div',
            { style: { fontSize: '18px', fontWeight: '800', color: '#059669' } },
            totalStudents,
          ),
        ),
        h(
          'div',
          {
            style: {
              textAlign: 'center',
              padding: '8px 16px',
              background: '#fffbeb',
              borderRadius: '8px',
              border: '1px solid #fde68a',
            },
          },
          h(
            'div',
            { style: { fontSize: '11px', fontWeight: '700', color: '#92400e' } },
            'TỔNG SỐ LABS',
          ),
          h('div', { style: { fontSize: '18px', fontWeight: '800', color: '#d97706' } }, totalLabs),
        ),
      ),
    ),
  );
}
