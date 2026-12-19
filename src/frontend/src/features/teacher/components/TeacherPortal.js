import { h, useState } from '../../../lib/react.js';
import { TeacherDashboard } from './TeacherDashboard.js';
import { TeacherClassWorkspace } from './TeacherClassWorkspace.js';
import { TeacherLabDetailPage } from './TeacherLabDetailPage.js';

export function TeacherPortal({
  activeLabId,
  labDetails,
  setActiveLabId,
  refreshLabs,
  refreshDetails,
  queue,
  handleReview,
  setE2eStatusText,
}) {
  const [selectedClassId, setSelectedClassId] = useState(null);

  // When a lab is selected, render the Dedicated Lab Detail Page
  if (activeLabId) {
    return h(TeacherLabDetailPage, {
      labId: activeLabId,
      classroom: selectedClassId ? { id: selectedClassId, name: `Lớp #${selectedClassId}` } : null,
      labDetails,
      queue,
      onBack: () => {
        if (setActiveLabId) setActiveLabId(null);
      },
      onReview: handleReview,
      onLabUpdated: () => {
        if (refreshDetails) refreshDetails();
        if (refreshLabs) refreshLabs();
      },
      setE2eStatusText,
    });
  }

  // When a class is selected, render the Class Workspace (Overview, Announcements, Roster, Labs)
  if (selectedClassId) {
    return h(TeacherClassWorkspace, {
      classId: selectedClassId,
      onBack: () => setSelectedClassId(null),
      onSelectLab: (labId) => {
        if (setActiveLabId) setActiveLabId(labId);
      },
    });
  }

  // Default: Teacher Dashboard (Lists all classes assigned to this teacher)
  return h(TeacherDashboard, {
    onSelectClass: (classId) => setSelectedClassId(classId),
    queue,
    activeLabId,
    labDetails,
    onReview: handleReview,
    setE2eStatusText,
    onPublished: () => {
      if (refreshDetails) refreshDetails();
      if (refreshLabs) refreshLabs();
    },
  });
}
