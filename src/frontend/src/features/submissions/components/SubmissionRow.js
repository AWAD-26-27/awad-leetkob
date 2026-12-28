import { h, Fragment, useState, useRef } from '../../../lib/react.js';
import { Badge, Button, Input } from '../../../components/ui/index.js';
import { formatTime } from '../../../utils/formatTime.js';
import { VERDICT_CONFIG } from '../../../config/constants.js';
import { submitAppeal } from '../../appeals/index.js';
import { useToast } from '../../../providers/ToastProvider.js';

const VERDICT_EXPLANATIONS = {
  Accepted: 'Tất cả test case đều đạt yêu cầu. Mã nguồn đã vượt qua toàn bộ kiểm thử chức năng.',
  AC: 'Tất cả test case đều đạt yêu cầu. Mã nguồn đã vượt qua toàn bộ kiểm thử chức năng.',
  WA: 'Wrong Answer — Kết quả đầu ra của chương trình không khớp với đáp án mẫu ở một hoặc nhiều test case.',
  CE: 'Compilation Error — Mã nguồn có lỗi cú pháp hoặc thiếu thư viện nên không thể biên dịch.',
  TLE: 'Time Limit Exceeded — Chương trình chạy quá thời gian cho phép (kiểm tra vòng lặp vô hạn hoặc độ phức tạp thuật toán).',
  MLE: 'Memory Limit Exceeded — Chương trình sử dụng vượt quá bộ nhớ cho phép.',
  RE: 'Runtime Error — Chương trình gặp lỗi khi thực thi (chia cho 0, truy cập ngoài mảng, hoặc thoát bất thường).',
  OLE: 'Output Limit Exceeded — Chương trình in ra quá nhiều dữ liệu.',
  SystemError: 'System Error — Hệ thống chấm gặp sự cố khi xử lý bài nộp.',
};

export function SubmissionRow({ sub, isSelected = false, onSelect, onAppealSubmitted }) {
  const { toast } = useToast();
  const [appealingDeductionId, setAppealingDeductionId] = useState(null);
  const [appealReason, setAppealReason] = useState('');
  const appealReasonRef = useRef('');
  const [submittingAppeal, setSubmittingAppeal] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [submittedAppeals, setSubmittedAppeals] = useState({});

  const isJudged = sub.status === 'judged';
  const isAccepted = sub.judgeVerdict === 'Accepted' || sub.judgeVerdict === 'AC';
  const verdictVariant =
    VERDICT_CONFIG[sub.judgeVerdict]?.variant || (isAccepted ? 'success' : 'danger');
  const testVerdicts = Array.isArray(sub.testVerdicts) ? sub.testVerdicts : [];
  const publishedGrade = sub.publishedGrade;

  const handleAppealSubmit = async (deductionId) => {
    const reason = (appealReasonRef.current || appealReason).trim();
    if (!reason) {
      toast.error('Vui lòng nhập lý do phúc khảo');
      return;
    }
    setSubmittingAppeal(true);
    try {
      await submitAppeal(sub.id, { deductionId, reason });
      setSubmittedAppeals((previous) => ({ ...previous, [deductionId]: true }));
      toast.success('Đã gửi yêu cầu phúc khảo');
      setAppealingDeductionId(null);
      appealReasonRef.current = '';
      setAppealReason('');
      if (onAppealSubmitted) onAppealSubmitted();
    } catch (err) {
      toast.error(err.detail || err.message || 'Không thể gửi phúc khảo');
    } finally {
      setSubmittingAppeal(false);
    }
  };

  const failedTests = testVerdicts.filter(
    (tv) => tv.verdict !== 'AC' && tv.verdict !== 'Accepted' && tv.verdict !== 'SKIPPED',
  );
  let systemErrorDetail = null;
  if (sub.judgeDetail) {
    try {
      const parsed =
        typeof sub.judgeDetail === 'string' ? JSON.parse(sub.judgeDetail) : sub.judgeDetail;
      systemErrorDetail = parsed?.error || null;
    } catch {
      systemErrorDetail = String(sub.judgeDetail);
    }
  }

  return h(
    Fragment,
    null,
    h(
      'tr',
      {
        key: sub.id,
        id: `submission-row-${sub.id}`,
        onClick: onSelect,
        style: {
          borderBottom: isSelected ? 'none' : '1px solid #f1f5f9',
          cursor: onSelect ? 'pointer' : 'default',
          backgroundColor: isSelected ? '#eff6ff' : 'transparent',
        },
      },
      h(
        'td',
        {
          style: {
            padding: '10px 12px',
            fontFamily: 'monospace',
            fontWeight: '600',
            color: '#2563eb',
          },
        },
        `#${sub.id}`,
      ),
      h(
        'td',
        { style: { padding: '10px 12px' } },
        h(
          Badge,
          {
            variant:
              sub.status === 'judged' ? 'success' : sub.status === 'judging' ? 'info' : 'warning',
            style: { fontWeight: '600' },
          },
          sub.status.toUpperCase(),
        ),
      ),
      h(
        'td',
        { style: { padding: '10px 12px' } },
        isJudged
          ? h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
              h(
                Badge,
                {
                  variant: verdictVariant,
                  style: { fontWeight: '600', padding: '3px 8px', alignSelf: 'flex-start' },
                },
                isAccepted ? sub.judgeVerdict : sub.judgeVerdict || 'PENDING',
              ),
              testVerdicts.length > 0 &&
                h(
                  'div',
                  { style: { display: 'flex', flexWrap: 'wrap', gap: '4px' } },
                  testVerdicts.map((tv) =>
                    h(
                      'span',
                      {
                        key: tv.ordinal,
                        style: {
                          fontSize: '11px',
                          padding: '1px 5px',
                          borderRadius: '4px',
                          backgroundColor:
                            tv.verdict === 'AC' || tv.verdict === 'Accepted'
                              ? '#dcfce7'
                              : tv.verdict === 'SKIPPED'
                                ? '#f1f5f9'
                                : '#fee2e2',
                          color:
                            tv.verdict === 'AC' || tv.verdict === 'Accepted'
                              ? '#166534'
                              : tv.verdict === 'SKIPPED'
                                ? '#475569'
                                : '#991b1b',
                          fontFamily: 'monospace',
                        },
                      },
                      `#${tv.ordinal}:${tv.verdict}`,
                    ),
                  ),
                ),
            )
          : h(
              'span',
              {
                style: {
                  color: '#d97706',
                  fontWeight: '500',
                  fontSize: '12px',
                },
              },
              'Đang chấm...',
            ),
      ),
      h(
        'td',
        {
          style: {
            padding: '10px 12px',
            color: '#64748b',
            fontSize: '12px',
          },
        },
        formatTime(sub.createdAt || sub.created_at || Date.now()),
      ),
      h(
        'td',
        { style: { padding: '10px 12px' } },
        sub.publishedAt || publishedGrade
          ? h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
              h(
                'span',
                { style: { color: '#059669', fontWeight: '600', fontSize: '13px' } },
                publishedGrade?.score !== undefined
                  ? `${publishedGrade.score} điểm`
                  : sub.grade !== undefined
                    ? `${sub.grade} điểm`
                    : 'Đã công bố',
              ),
              Array.isArray(publishedGrade?.deductions) &&
                publishedGrade.deductions.map((d) =>
                  h(
                    'div',
                    {
                      key: d.id || d.deductionId,
                      style: {
                        fontSize: '11.5px',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '6px',
                        padding: '6px 8px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                      },
                    },
                    h(
                      'div',
                      { style: { color: '#b91c1c', fontWeight: '600' } },
                      `${d.constraintCode || d.constraint || 'Vi phạm'} (-${d.deduction}đ)`,
                    ),
                    d.reason && h('div', { style: { color: '#334155' } }, `Lý do: ${d.reason}`),
                    d.evidence?.length > 0 &&
                      h(
                        'ul',
                        { 'aria-label': 'Bằng chứng', style: { color: '#64748b', margin: '0' } },
                        d.evidence.map(({ line, text }, index) =>
                          h('li', { key: `${line}:${index}` }, `Dòng ${line}: ${text}`),
                        ),
                      ),
                    d.appeal
                      ? h(
                          'div',
                          { style: { color: '#1e40af', fontSize: '11px' } },
                          `Phúc khảo: ${d.appeal.status.toUpperCase()}`,
                          d.appeal.decisionReason && ` — ${d.appeal.decisionReason}`,
                        )
                      : submittedAppeals[d.id || d.deductionId]
                        ? h('div', { style: { color: '#1e40af' } }, 'Phúc khảo: PENDING')
                        : appealingDeductionId === (d.id || d.deductionId)
                          ? h(
                              'div',
                              {
                                style: {
                                  display: 'flex',
                                  gap: '4px',
                                  alignItems: 'center',
                                  marginTop: '2px',
                                },
                              },
                              h(Input, {
                                placeholder: 'Lý do phúc khảo...',
                                defaultValue: appealReasonRef.current,
                                onInput: (e) => {
                                  appealReasonRef.current = e.target.value;
                                },
                              }),
                              h(
                                Button,
                                {
                                  size: 'sm',
                                  variant: 'primary',
                                  loading: submittingAppeal,
                                  onClick: () => handleAppealSubmit(d.id || d.deductionId),
                                },
                                'Gửi',
                              ),
                              h(
                                Button,
                                {
                                  size: 'sm',
                                  variant: 'secondary',
                                  onClick: () => {
                                    setAppealingDeductionId(null);
                                    appealReasonRef.current = '';
                                    setAppealReason('');
                                  },
                                },
                                'Hủy',
                              ),
                            )
                          : h(
                              Button,
                              {
                                size: 'sm',
                                variant: 'outline',
                                onClick: () => setAppealingDeductionId(d.id || d.deductionId),
                              },
                              'Phúc khảo',
                            ),
                  ),
                ),
            )
          : h(
              'span',
              {
                style: {
                  color: '#64748b',
                  fontSize: '11.5px',
                  background: '#f1f5f9',
                  padding: '2px 8px',
                  borderRadius: '4px',
                },
              },
              'Chờ công bố (Hidden until TA publishes)',
            ),
      ),
      h(
        'td',
        { style: { padding: '10px 12px' }, onClick: (e) => e.stopPropagation() },
        h(
          Button,
          {
            variant: 'outline',
            size: 'sm',
            onClick: () => setShowCodeModal(true),
            style: { fontSize: '12px', padding: '4px 10px' },
          },
          'Submit code',
        ),
      ),
    ),
    showCodeModal &&
      h(
        'div',
        {
          onClick: () => setShowCodeModal(false),
          style: {
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          },
        },
        h(
          'div',
          {
            onClick: (e) => e.stopPropagation(),
            style: {
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              width: '100%',
              maxWidth: '720px',
              maxHeight: '80vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            },
          },
          h(
            'div',
            {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 18px',
                borderBottom: '1px solid #e2e8f0',
              },
            },
            h(
              'div',
              { style: { fontWeight: '700', fontSize: '15px', color: '#0f172a' } },
              `Mã nguồn bài nộp #${sub.id}`,
            ),
            h(
              Button,
              { variant: 'outline', size: 'sm', onClick: () => setShowCodeModal(false) },
              'Đóng',
            ),
          ),
          h(
            'pre',
            {
              style: {
                margin: 0,
                padding: '16px 18px',
                backgroundColor: '#0f172a',
                color: '#f8fafc',
                fontSize: '13px',
                fontFamily: 'monospace',
                overflow: 'auto',
                flex: 1,
              },
            },
            sub.sourceCode || '// Không có mã nguồn',
          ),
        ),
      ),
    isSelected &&
      h(
        'tr',
        {
          key: `${sub.id}-detail`,
          style: { backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' },
        },
        h(
          'td',
          { colSpan: 6, style: { padding: '14px 16px' } },
          h(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
            h(
              'div',
              { style: { fontSize: '13px', fontWeight: '600', color: '#0f172a' } },
              isJudged
                ? VERDICT_EXPLANATIONS[sub.judgeVerdict] || `Kết quả: ${sub.judgeVerdict || 'N/A'}`
                : 'Bài nộp đang trong hàng đợi hoặc đang được chấm.',
            ),
            systemErrorDetail &&
              h(
                'div',
                {
                  style: {
                    fontSize: '12.5px',
                    color: '#b91c1c',
                    fontFamily: 'monospace',
                    backgroundColor: '#fef2f2',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #fecaca',
                  },
                },
                `Chi tiết lỗi: ${systemErrorDetail}`,
              ),
            failedTests.length > 0 &&
              h(
                'div',
                { style: { fontSize: '12.5px', color: '#b91c1c', fontWeight: '600' } },
                `Vị trí lỗi: ${failedTests.map((tv) => `Test #${tv.ordinal} (${tv.verdict})`).join(', ')}`,
              ),
            testVerdicts.length > 0 &&
              h(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
                testVerdicts.map((tv) =>
                  h(
                    'span',
                    {
                      key: tv.ordinal,
                      style: {
                        fontSize: '12px',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontFamily: 'monospace',
                        border: '1px solid #e2e8f0',
                        backgroundColor:
                          tv.verdict === 'AC' || tv.verdict === 'Accepted'
                            ? '#dcfce7'
                            : tv.verdict === 'SKIPPED'
                              ? '#f1f5f9'
                              : '#fee2e2',
                        color:
                          tv.verdict === 'AC' || tv.verdict === 'Accepted'
                            ? '#166534'
                            : tv.verdict === 'SKIPPED'
                              ? '#475569'
                              : '#991b1b',
                      },
                    },
                    `Test #${tv.ordinal}: ${tv.verdict}`,
                  ),
                ),
              ),
            (sub.sourceCode || sub.code) &&
              h(
                'div',
                { style: { marginTop: '4px' } },
                h(
                  'div',
                  {
                    style: {
                      fontSize: '12px',
                      fontWeight: '600',
                      color: '#475569',
                      marginBottom: '4px',
                    },
                  },
                  'Mã nguồn đã nộp:',
                ),
                h(
                  'pre',
                  {
                    style: {
                      margin: 0,
                      padding: '12px 14px',
                      borderRadius: '8px',
                      backgroundColor: '#0f172a',
                      color: '#f8fafc',
                      fontFamily: 'monospace',
                      fontSize: '12.5px',
                      lineHeight: '1.5',
                      overflowX: 'auto',
                      maxHeight: '280px',
                      overflowY: 'auto',
                    },
                  },
                  sub.sourceCode || sub.code,
                ),
              ),
          ),
        ),
      ),
  );
}
