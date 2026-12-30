import { h, useState } from '../../../lib/react.js';
import { Card, Badge, Spinner } from '../../../components/ui/index.js';

export function LabClassGradesTable({ students = [], loading = false }) {
  const [selectedStudent, setSelectedStudent] = useState(null);
  const getStatusBadge = (status) => {
    if (status === 'Accepted') return { variant: 'success', text: 'Accepted (AC)' };
    if (status === 'WA') return { variant: 'danger', text: 'Wrong Answer (WA)' };
    if (status === 'TLE') return { variant: 'danger', text: 'Time Limit (TLE)' };
    if (status === 'CE') return { variant: 'danger', text: 'Compile Error (CE)' };
    if (status === 'queued') return { variant: 'warning', text: 'Đang chờ chấm' };
    if (status === 'judging') return { variant: 'info', text: 'Đang chấm' };
    return { variant: 'neutral', text: 'Chưa nộp bài' };
  };

  const getReviewBadge = (reviewStatus, deductions = []) => {
    if (reviewStatus === 'pending')
      return { color: '#d97706', bg: '#fffbeb', text: '⏳ Chờ xét duyệt' };
    if (reviewStatus === 'confirmed')
      return { color: '#dc2626', bg: '#fef2f2', text: '⚠️ Đã trừ điểm' };
    if (deductions.length > 0) return { color: '#dc2626', bg: '#fef2f2', text: '⚠️ Có vi phạm' };
    return { color: '#059669', bg: '#ecfdf5', text: '✓ Hợp lệ' };
  };

  return h(
    Card,
    { style: { padding: '24px', border: '1px solid #e2e8f0', borderRadius: '12px' } },
    h(
      'div',
      {
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
          flexWrap: 'wrap',
          gap: '8px',
        },
      },
      h(
        'div',
        null,
        h(
          'h3',
          { style: { fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: 0 } },
          'Bảng Điểm & Danh Sách Nộp Bài Của Lớp',
        ),
        h(
          'div',
          { style: { fontSize: '13px', color: '#64748b', marginTop: '2px' } },
          'Theo dõi toàn bộ sinh viên, số lần nộp bài, kết quả chấm điểm và khấu trừ vi phạm.',
        ),
      ),
      h(
        'span',
        { style: { fontSize: '13px', fontWeight: '600', color: '#334155' } },
        `Tổng số: ${students.length} sinh viên`,
      ),
    ),

    loading
      ? h(Spinner, { center: true, size: 32, label: 'Đang tải bảng điểm lớp học...' })
      : students.length === 0
        ? h(
            'div',
            { style: { padding: '32px', textAlign: 'center', color: '#64748b' } },
            'Lớp học chưa có sinh viên nào.',
          )
        : h(
            'div',
            { style: { overflowX: 'auto' } },
            h(
              'table',
              {
                style: {
                  width: '100%',
                  borderCollapse: 'collapse',
                  textAlign: 'left',
                  fontSize: '13.5px',
                },
              },
              h(
                'thead',
                null,
                h(
                  'tr',
                  {
                    style: {
                      borderBottom: '2px solid #e2e8f0',
                      color: '#475569',
                      fontWeight: '600',
                    },
                  },
                  h('th', { style: { padding: '12px 10px', width: '45px' } }, 'STT'),
                  h('th', { style: { padding: '12px 10px' } }, 'Sinh viên'),
                  h(
                    'th',
                    { style: { padding: '12px 10px', textAlign: 'center' } },
                    'Số lần submit',
                  ),
                  h('th', { style: { padding: '12px 10px' } }, 'Trạng thái'),
                  h('th', { style: { padding: '12px 10px', textAlign: 'center' } }, 'Điểm số'),
                  h('th', { style: { padding: '12px 10px' } }, 'Khấu trừ vi phạm'),
                  h('th', { style: { padding: '12px 10px', textAlign: 'center' } }, 'Xét duyệt'),
                ),
              ),
              h(
                'tbody',
                null,
                students.map((stu, idx) => {
                  const statusInfo = getStatusBadge(stu.latestStatus);
                  const revInfo = getReviewBadge(stu.reviewStatus, stu.deductions);
                  return h(
                    'tr',
                    {
                      key: stu.id,
                      onClick: () => setSelectedStudent(stu),
                      title: 'Nhấn để xem danh sách bài nộp và điểm',
                      style: { borderBottom: '1px solid #f1f5f9', cursor: 'pointer' },
                    },
                    h('td', { style: { padding: '12px 10px', color: '#64748b' } }, idx + 1),
                    h(
                      'td',
                      { style: { padding: '12px 10px' } },
                      h(
                        'div',
                        { style: { fontWeight: '600', color: '#0f172a' } },
                        stu.name || stu.username,
                      ),
                      h(
                        'div',
                        { style: { fontSize: '12px', color: '#64748b', fontFamily: 'monospace' } },
                        `@${stu.username}`,
                      ),
                    ),
                    h(
                      'td',
                      { style: { padding: '12px 10px', textAlign: 'center' } },
                      h(
                        'span',
                        {
                          style: {
                            fontWeight: '700',
                            padding: '3px 9px',
                            borderRadius: '12px',
                            background: stu.submissionCount > 0 ? '#eff6ff' : '#f1f5f9',
                            color: stu.submissionCount > 0 ? '#1d4ed8' : '#64748b',
                            fontSize: '12.5px',
                          },
                        },
                        `${stu.submissionCount} lần`,
                      ),
                    ),
                    h(
                      'td',
                      { style: { padding: '12px 10px' } },
                      h(Badge, { variant: statusInfo.variant }, statusInfo.text),
                    ),
                    h(
                      'td',
                      { style: { padding: '12px 10px', textAlign: 'center' } },
                      stu.score !== null
                        ? h(
                            'span',
                            {
                              style: {
                                fontSize: '15px',
                                fontWeight: '800',
                                color:
                                  stu.score >= 8
                                    ? '#059669'
                                    : stu.score >= 5
                                      ? '#d97706'
                                      : '#dc2626',
                              },
                            },
                            `${stu.score} / 10`,
                          )
                        : h('span', { style: { color: '#94a3b8' } }, '—'),
                    ),
                    h(
                      'td',
                      { style: { padding: '12px 10px' } },
                      stu.deductions && stu.deductions.length > 0
                        ? stu.deductions.map((d, i) =>
                            h(
                              'div',
                              { key: i, style: { fontSize: '12px', color: '#b91c1c' } },
                              `-${d.deduction}đ (${d.code})`,
                            ),
                          )
                        : h(
                            'span',
                            { style: { color: '#059669', fontSize: '12.5px' } },
                            'Không vi phạm',
                          ),
                    ),
                    h(
                      'td',
                      { style: { padding: '12px 10px', textAlign: 'center' } },
                      h(
                        'span',
                        {
                          style: {
                            fontSize: '12px',
                            fontWeight: '600',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            color: revInfo.color,
                            background: revInfo.bg,
                          },
                        },
                        revInfo.text,
                      ),
                    ),
                  );
                }),
              ),
            ),
          ),

    selectedStudent &&
      h(
        'div',
        {
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': `Danh sách bài nộp của ${selectedStudent.name || selectedStudent.username}`,
          onClick: () => setSelectedStudent(null),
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
            onClick: (e) => e.stopPropagation(),
            style: {
              backgroundColor: '#fff',
              borderRadius: '12px',
              padding: '24px',
              maxWidth: '640px',
              width: '92%',
              maxHeight: '80vh',
              overflowY: 'auto',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15)',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            },
          },
          h(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid #e2e8f0',
                paddingBottom: '12px',
              },
            },
            h(
              'div',
              null,
              h(
                'h3',
                { style: { margin: 0, fontSize: '17px', fontWeight: '700', color: '#0f172a' } },
                `${selectedStudent.name || selectedStudent.username} (@${selectedStudent.username})`,
              ),
              h(
                'div',
                { style: { fontSize: '13px', color: '#64748b', marginTop: '2px' } },
                `Điểm cuối cùng (lần nộp mới nhất): ${
                  selectedStudent.score !== null && selectedStudent.score !== undefined
                    ? `${selectedStudent.score} / 10`
                    : '—'
                }`,
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => setSelectedStudent(null),
                style: {
                  border: '1px solid #cbd5e1',
                  background: '#fff',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  cursor: 'pointer',
                  fontWeight: '600',
                },
              },
              'Đóng',
            ),
          ),
          !selectedStudent.submissions || selectedStudent.submissions.length === 0
            ? h(
                'div',
                { style: { textAlign: 'center', color: '#64748b', padding: '20px' } },
                'Sinh viên chưa có bài nộp nào.',
              )
            : h(
                'table',
                { style: { width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' } },
                h(
                  'thead',
                  null,
                  h(
                    'tr',
                    { style: { borderBottom: '2px solid #e2e8f0', color: '#475569' } },
                    h('th', { style: { padding: '8px', textAlign: 'left' } }, 'Mã bài nộp'),
                    h('th', { style: { padding: '8px', textAlign: 'left' } }, 'Thời gian'),
                    h('th', { style: { padding: '8px', textAlign: 'left' } }, 'Trạng thái'),
                    h('th', { style: { padding: '8px', textAlign: 'center' } }, 'Điểm'),
                  ),
                ),
                h(
                  'tbody',
                  null,
                  selectedStudent.submissions.map((sub, i) => {
                    const info = getStatusBadge(
                      sub.status === 'judged' ? sub.judgeVerdict : sub.status,
                    );
                    const isLatest = i === 0;
                    return h(
                      'tr',
                      {
                        key: sub.id,
                        style: {
                          borderBottom: '1px solid #f1f5f9',
                          backgroundColor: isLatest ? '#f0fdf4' : 'transparent',
                        },
                      },
                      h(
                        'td',
                        { style: { padding: '10px 8px', fontWeight: '600' } },
                        `#${sub.id}`,
                        isLatest &&
                          h(
                            'span',
                            {
                              style: {
                                marginLeft: '6px',
                                fontSize: '11px',
                                padding: '2px 6px',
                                borderRadius: '999px',
                                backgroundColor: '#dcfce7',
                                color: '#166534',
                                fontWeight: '700',
                              },
                            },
                            'Điểm cuối',
                          ),
                      ),
                      h(
                        'td',
                        { style: { padding: '10px 8px', color: '#64748b', fontSize: '12.5px' } },
                        sub.createdAt ? new Date(sub.createdAt).toLocaleString('vi-VN') : '—',
                      ),
                      h(
                        'td',
                        { style: { padding: '10px 8px' } },
                        h(Badge, { variant: info.variant }, info.text),
                      ),
                      h(
                        'td',
                        {
                          style: {
                            padding: '10px 8px',
                            textAlign: 'center',
                            fontWeight: '700',
                          },
                        },
                        sub.score !== null && sub.score !== undefined ? `${sub.score} / 10` : '—',
                      ),
                    );
                  }),
                ),
              ),
        ),
      ),
  );
}
