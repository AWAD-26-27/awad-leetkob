import { h, useState, useEffect } from '../../../lib/react.js';
import { useUrlTab } from '../../../lib/useUrlTab.js';
import { Button } from '../../../components/ui/index.js';
import { LabDetailsCard } from '../../labs/index.js';
import { fetchLabGrades } from '../../teacher/api/index.js';
import { LabClassGradesTable } from '../../teacher/components/LabClassGradesTable.js';
import {
  CodeEditorWindow,
  SubmissionStepper,
  StudentSubmissionsTable,
} from '../../submissions/index.js';

export function StudentLabWorkspace({
  lab,
  labDetails,
  onBackToList,
  activeSub,
  submissionsList,
  submittingCode,
  handleCodeSubmit,
  refreshDetails,
  refreshLabs,
}) {
  const [activeTab, setActiveTab] = useUrlTab('tab', 'summaries', [
    'summaries',
    'coding',
    'history',
    'grades',
  ]);
  const [gradesData, setGradesData] = useState(null);
  const [loadingGrades, setLoadingGrades] = useState(false);

  useEffect(() => {
    if (activeTab !== 'grades' || !lab?.id) return;
    let cancelled = false;
    setLoadingGrades(true);
    fetchLabGrades(lab.id)
      .then((res) => {
        if (!cancelled) setGradesData(res);
      })
      .catch(() => {
        if (!cancelled) setGradesData(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingGrades(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, lab?.id]);

  const tabs = [
    { key: 'summaries', label: 'Summaries' },
    { key: 'coding', label: 'Coding' },
    { key: 'history', label: 'History & Queue', count: submissionsList?.length || 0 },
    { key: 'grades', label: 'Bảng điểm lớp' },
  ];

  return h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', gap: '16px' } },
    // Top Bar: Back button, Lab title & Tabs
    h(
      'div',
      {
        style: {
          backgroundColor: '#ffffff',
          padding: '16px 20px 0 20px',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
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
            gap: '10px',
            marginBottom: '14px',
          },
        },
        h(
          Button,
          {
            id: 'student-lab-back-btn',
            variant: 'outline',
            size: 'sm',
            onClick: onBackToList,
            style: { fontSize: '13px', padding: '5px 12px' },
          },
          '← Trở về danh sách bài lab',
        ),
        h(
          'div',
          { style: { fontSize: '16px', fontWeight: '700', color: '#0f172a' } },
          lab?.title || (labDetails?.title ? labDetails.title : `Lab #${lab?.id}`),
        ),
        lab?.publishedAt
          ? h(
              'span',
              {
                style: {
                  fontSize: '11.5px',
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  backgroundColor: '#ecfdf5',
                  color: '#059669',
                  fontWeight: '600',
                  border: '1px solid #a7f3d0',
                },
              },
              'Đã công bố điểm',
            )
          : h('span', null),
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            gap: '8px',
            borderTop: '1px solid #e2e8f0',
            paddingTop: '4px',
            overflowX: 'auto',
          },
          role: 'tablist',
        },
        tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return h(
            'button',
            {
              key: tab.key,
              id: `student-lab-tab-${tab.key}`,
              type: 'button',
              role: 'tab',
              'aria-selected': isActive,
              onClick: () => setActiveTab(tab.key),
              style: {
                padding: '10px 16px',
                fontSize: '14px',
                fontWeight: isActive ? '600' : '500',
                color: isActive ? '#2563eb' : '#64748b',
                backgroundColor: 'transparent',
                border: 'none',
                borderBottom: isActive ? '2px solid #2563eb' : '2px solid transparent',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                whiteSpace: 'nowrap',
              },
            },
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
                    backgroundColor: isActive ? '#eff6ff' : '#f1f5f9',
                    color: isActive ? '#2563eb' : '#64748b',
                  },
                },
                tab.count,
              ),
          );
        }),
      ),
    ),

    // Tab 1: Summaries (LeetCode-style description)
    activeTab === 'summaries' &&
      labDetails &&
      h(LabDetailsCard, {
        lab: labDetails,
        onPublished: () => refreshDetails && refreshDetails(),
        onLabUpdated: () => {
          if (refreshDetails) refreshDetails();
          if (refreshLabs) refreshLabs();
        },
      }),

    // Tab 2: Coding (Editor & Submission)
    activeTab === 'coding' &&
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '16px' } },
        activeSub && h(SubmissionStepper, { submission: activeSub }),
        h(CodeEditorWindow, {
          labId: lab?.id,
          onSubmit: handleCodeSubmit,
          submitting: submittingCode,
        }),
      ),

    // Tab 3: History & Queue (Submitted code list & live queue status)
    activeTab === 'history' &&
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '16px' } },
        activeSub && h(SubmissionStepper, { submission: activeSub }),
        h(StudentSubmissionsTable, { submissions: submissionsList }),
      ),

    // Tab 4: Class Grades
    activeTab === 'grades' &&
      h(LabClassGradesTable, {
        students: gradesData?.students || [],
        loading: loadingGrades,
      }),
  );
}
