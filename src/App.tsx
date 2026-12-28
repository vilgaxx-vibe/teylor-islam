import { useState } from 'react';
import { DemoChrome } from './components/DemoChrome';
import { createInitialDemoState, SAMPLE_BANK_PAYMENTS } from './data/initialData';
import { AdminApplicationsPage } from './pages/AdminApplicationsPage';
import { AdminGroupsPage } from './pages/AdminGroupsPage';
import { AgeVerificationPage } from './pages/AgeVerificationPage';
import { BankPaymentPage } from './pages/BankPaymentPage';
import { CourseSelectionPage } from './pages/CourseSelectionPage';
import { HomePage } from './pages/HomePage';
import { RegistrationPage } from './pages/RegistrationPage';
import { StudentCabinetPage } from './pages/StudentCabinetPage';
import {
  AdminViewId,
  AgeVerificationMethod,
  Application,
  BankPaymentRecord,
  CourseGroup,
  DemoState,
  EnrollmentStatus,
  RoleMode,
  StudentProfile,
  StudentViewId,
} from './types';
import {
  assignPayments,
  getUnknownPayments,
  matchPaymentsToApplications,
} from './utils/excelReconcile';
import { extractInn14, parseKyrgyzInn } from './utils/format';
import { hasOpenApplication, isAgeSuitable, isGroupFull } from './utils/groups';

export default function App() {
  // Purely in-memory state: no backend, no database, no localStorage.
  const [state, setState] = useState<DemoState>(() => createInitialDemoState());
  const [role, setRole] = useState<RoleMode>('student');
  const [studentView, setStudentView] = useState<StudentViewId>('home');
  const [adminView, setAdminView] = useState<AdminViewId>('applications');
  const [isRepeatEnrollment, setIsRepeatEnrollment] = useState(false);

  const activeApplication: Application =
    state.applications.find((a) => a.id === state.activeApplicationId) ?? state.applications[0];

  const selectedGroup: CourseGroup | undefined = state.groups.find(
    (g) => g.id === state.selectedGroupId
  );

  const studentAge =
    parseKyrgyzInn(state.studentProfile.inn).age ?? activeApplication.age ?? 14;

  const canEnroll = (group: CourseGroup, age: number, inn: string) =>
    isAgeSuitable(group, age) &&
    !isGroupFull(group) &&
    !hasOpenApplication(state.applications, inn, group.id);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'instant' });

  const getSavedAgeMethod = (inn: string): AgeVerificationMethod => {
    const existing = state.applications.find(
      (a) => a.inn === inn && a.ageVerificationMethod !== 'none'
    );
    return existing?.ageVerificationMethod ?? 'none';
  };

  const handleResetDemo = () => {
    setState(createInitialDemoState());
    setIsRepeatEnrollment(false);
    setStudentView('home');
    setAdminView('applications');
    scrollTop();
  };

  const handleRoleChange = (nextRole: RoleMode) => {
    setRole(nextRole);
    scrollTop();
  };

  const handleGoHome = () => {
    setRole('student');
    setStudentView('home');
    setIsRepeatEnrollment(false);
    scrollTop();
  };

  // --- Student flows ---
  const handleStartEnrollment = (preselectedGroupId?: string) => {
    setIsRepeatEnrollment(false);
    setState((prev) => ({ ...prev, selectedGroupId: preselectedGroupId ?? '' }));
    setRole('student');
    setStudentView('register');
    scrollTop();
  };

  const handleRegistrationSubmit = (profile: StudentProfile) => {
    const savedMethod =
      profile.ageVerificationMethod !== 'none'
        ? profile.ageVerificationMethod
        : getSavedAgeMethod(profile.inn);

    setState((prev) => ({
      ...prev,
      studentProfile: {
        ...profile,
        ageVerificationMethod: savedMethod,
      },
    }));

    // Skip age verification step if age is already confirmed for this INN
    if (savedMethod === 'tunduk' || savedMethod === 'document') {
      setStudentView('courses');
    } else {
      setStudentView('age-verify');
    }
    scrollTop();
  };

  const handleAgeVerificationContinue = (
    method: AgeVerificationMethod,
    parentName?: string
  ) => {
    setState((prev) => ({
      ...prev,
      studentProfile: {
        ...prev.studentProfile,
        ageVerificationMethod: method,
        parentName: parentName ?? prev.studentProfile.parentName,
      },
    }));
    setStudentView('courses');
    scrollTop();
  };

  const handleSubmitApplication = () => {
    const profile = state.studentProfile;
    const studentName = profile.fullName.trim() || activeApplication.studentName;
    const inn =
      profile.inn.replace(/\D/g, '').length === 14 ? profile.inn : activeApplication.inn;
    const age = parseKyrgyzInn(inn).age ?? activeApplication.age;
    // Место могли занять, пока ученик был на экране оплаты
    if (!selectedGroup || !canEnroll(selectedGroup, age, inn)) {
      setStudentView('courses');
      scrollTop();
      return;
    }
    const phone = profile.phone.trim() || activeApplication.phone;
    const parentPhone = profile.parentPhone.trim() || activeApplication.parentPhone;
    const savedMethod =
      profile.ageVerificationMethod !== 'none'
        ? profile.ageVerificationMethod
        : getSavedAgeMethod(inn);
    const isAgeVerified = savedMethod === 'tunduk' || savedMethod === 'document';
    const scheduleLabel = `${selectedGroup.days}, ${selectedGroup.startTime} – ${selectedGroup.endTime}`;
    const courseLabel = `${selectedGroup.name} ${selectedGroup.level}`;

    const newApp: Application = {
      id: `app-${Date.now()}`,
      studentName,
      inn,
      age,
      phone,
      parentPhone,
      parentName: profile.parentName,
      groupId: selectedGroup.id,
      courseLabel,
      courseLevel: selectedGroup.level,
      scheduleLabel,
      amountDue: selectedGroup.price,
      amountPaid: 0,
      paymentCount: 0,
      paymentStatus: 'unpaid',
      paymentReason: null,
      enrollmentStatus: 'pending',
      ageVerified: isAgeVerified,
      ageVerificationMethod: savedMethod,
      coursePassed: false,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => {
      const assigned = assignPayments(prev.payments, [newApp, ...prev.applications]);
      return {
        ...prev,
        // Ученик мог заплатить до заявки: тогда платёж уже ждёт в «Неизвестных»
        applications: assigned.applications,
        payments: assigned.payments,
        activeApplicationId: newApp.id,
        studentProfile: {
          inn,
          fullName: studentName,
          phone,
          parentPhone,
          parentName: profile.parentName,
          consent: true,
          ageVerificationMethod: savedMethod,
        },
      };
    });

    setIsRepeatEnrollment(false);
    setStudentView('cabinet');
    scrollTop();
  };

  // Next course skips personal data AND skips age verification when already confirmed
  const handleEnrollNextFromCabinet = () => {
    const current = activeApplication;
    const savedMethod =
      current.ageVerificationMethod !== 'none'
        ? current.ageVerificationMethod
        : getSavedAgeMethod(current.inn);
    const nextGroup = state.groups.find(
      (g) => g.id !== current.groupId && canEnroll(g, current.age, current.inn)
    );

    setState((prev) => ({
      ...prev,
      selectedGroupId: nextGroup?.id ?? '',
      studentProfile: {
        inn: current.inn,
        fullName: current.studentName,
        phone: current.phone,
        parentPhone: current.parentPhone,
        parentName: current.parentName,
        consent: true,
        ageVerificationMethod: savedMethod,
      },
    }));

    setIsRepeatEnrollment(true);
    setRole('student');
    if (savedMethod === 'tunduk' || savedMethod === 'document') {
      setStudentView('courses');
    } else {
      setStudentView('age-verify');
    }
    scrollTop();
  };

  // --- Admin flows ---
  const handleUploadPayments = (payments: BankPaymentRecord[], fileName: string) => {
    setState((prev) => {
      const result = matchPaymentsToApplications(
        payments,
        prev.payments,
        prev.applications,
        fileName
      );
      return {
        ...prev,
        applications: result.applications,
        payments: result.payments,
        lastMatchSummary: result.summary,
      };
    });
  };

  const handleLoadSampleStatement = () => {
    const sampleRecords: BankPaymentRecord[] = SAMPLE_BANK_PAYMENTS.map((row, idx) => ({
      id: `sample-${Date.now()}-${idx}`,
      date: row.date,
      amount: row.amount,
      purpose: row.purpose,
      extractedInn: extractInn14(row.purpose),
    }));
    handleUploadPayments(sampleRecords, 'primer_vypiski_28_12.xlsx');
  };

  const handleToggleAgeVerified = (applicationId: string) => {
    setState((prev) => {
      const target = prev.applications.find((a) => a.id === applicationId);
      if (!target || target.ageVerificationMethod === 'tunduk') return prev;
      const nextMethod: AgeVerificationMethod =
        target.ageVerificationMethod === 'document' ? 'none' : 'document';
      const nextVerified = nextMethod === 'document';
      // Нельзя снять отметку о возрасте, пока запись подтверждена
      const hasConfirmed = prev.applications.some(
        (a) =>
          a.inn === target.inn &&
          (a.enrollmentStatus === 'confirmed' || a.enrollmentStatus === 'passed')
      );
      if (!nextVerified && hasConfirmed) return prev;
      // Persist confirmed age across all applications for this student INN
      return {
        ...prev,
        applications: prev.applications.map((a) =>
          a.inn === target.inn && a.ageVerificationMethod !== 'tunduk'
            ? {
                ...a,
                ageVerified: nextVerified,
                ageVerificationMethod: nextMethod,
              }
            : a
        ),
      };
    });
  };

  const handleSetEnrollmentStatus = (applicationId: string, nextStatus: EnrollmentStatus) => {
    setState((prev) => {
      const target = prev.applications.find((a) => a.id === applicationId);
      if (!target) return prev;
      const isAgeConfirmed =
        target.ageVerificationMethod === 'tunduk' ||
        target.ageVerificationMethod === 'document';
      if (nextStatus === 'confirmed' && (!isAgeConfirmed || target.paymentStatus !== 'paid')) {
        return prev;
      }

      const wasConfirmed =
        target.enrollmentStatus === 'confirmed' ||
        target.enrollmentStatus === 'passed' ||
        target.coursePassed;
      const group = prev.groups.find((g) => g.id === target.groupId);
      if (nextStatus === 'confirmed' && !wasConfirmed && group && isGroupFull(group)) {
        return prev;
      }
      const willBeConfirmed = nextStatus === 'confirmed' || nextStatus === 'passed';
      const delta = !wasConfirmed && willBeConfirmed ? 1 : wasConfirmed && !willBeConfirmed ? -1 : 0;

      return {
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === applicationId ? { ...a, enrollmentStatus: nextStatus } : a
        ),
        groups:
          delta === 0
            ? prev.groups
            : prev.groups.map((g) =>
                g.id === target.groupId
                  ? {
                      ...g,
                      enrolled: Math.max(0, Math.min(g.capacity, g.enrolled + delta)),
                    }
                  : g
              ),
      };
    });
  };

  const handleMarkCoursePassed = (applicationId: string) => {
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === applicationId && a.enrollmentStatus === 'confirmed'
          ? {
              ...a,
              coursePassed: true,
              enrollmentStatus: 'passed',
            }
          : a
      ),
    }));
  };

  const handleOpenStudentCabinetFromAdmin = (applicationId: string) => {
    setState((prev) => ({ ...prev, activeApplicationId: applicationId }));
    setRole('student');
    setStudentView('cabinet');
    scrollTop();
  };

  const handleSaveGroup = (updatedGroup: CourseGroup) => {
    const nextSchedule = `${updatedGroup.days}, ${updatedGroup.startTime} – ${updatedGroup.endTime}`;
    const nextCourseLabel = `${updatedGroup.name} ${updatedGroup.level}`;
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => (g.id === updatedGroup.id ? updatedGroup : g)),
      applications: prev.applications.map((a) =>
        a.groupId === updatedGroup.id
          ? {
              ...a,
              scheduleLabel: nextSchedule,
              courseLabel: nextCourseLabel,
              courseLevel: updatedGroup.level,
            }
          : a
      ),
    }));
  };

  const handleAddGroup = (newGroup: Omit<CourseGroup, 'id'>): string => {
    const id = `group-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      groups: [...prev.groups, { ...newGroup, id }],
    }));
    return id;
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-background text-light-on-background">
      <DemoChrome
        role={role}
        onRoleChange={handleRoleChange}
        onHome={handleGoHome}
        onResetDemo={handleResetDemo}
        showNavLinks={role === 'student' && studentView === 'home'}
        onOpenCabinet={() => {
          setRole('student');
          setStudentView('cabinet');
          scrollTop();
        }}
        activeAdminTab={adminView}
        onChangeAdminTab={(tab) => {
          setAdminView(tab);
          scrollTop();
        }}
      />

      {/* Новый key на каждый экран запускает анимацию появления */}
      <div
        key={role === 'student' ? studentView : adminView}
        className="flex-1 flex flex-col animate-view-enter"
      >
        {role === 'student' ? (
          <>
            {studentView === 'home' && (
              <HomePage
                groups={state.groups}
                onStartEnrollment={handleStartEnrollment}
                onOpenCabinet={() => {
                  setStudentView('cabinet');
                  scrollTop();
                }}
              />
            )}

            {studentView === 'register' && (
              <RegistrationPage
                profile={state.studentProfile}
                existingInns={state.applications.map((a) => a.inn)}
                onBack={() => {
                  setStudentView('home');
                  scrollTop();
                }}
                onSubmit={handleRegistrationSubmit}
              />
            )}

            {studentView === 'age-verify' && (
              <AgeVerificationPage
                profile={state.studentProfile}
                onBack={() => {
                  setStudentView(isRepeatEnrollment ? 'cabinet' : 'register');
                  scrollTop();
                }}
                onContinue={handleAgeVerificationContinue}
              />
            )}

            {studentView === 'courses' && (
              <CourseSelectionPage
                groups={state.groups}
                openGroupIds={state.groups
                  .filter((g) => hasOpenApplication(state.applications, state.studentProfile.inn, g.id))
                  .map((g) => g.id)}
                studentAge={studentAge}
                studentName={state.studentProfile.fullName}
                isRepeatEnrollment={isRepeatEnrollment}
                selectedGroupId={state.selectedGroupId}
                onSelectGroup={(groupId) =>
                  setState((prev) => ({ ...prev, selectedGroupId: groupId }))
                }
                onBack={() => {
                  const ageAlreadySaved =
                    state.studentProfile.ageVerificationMethod === 'tunduk' ||
                    state.studentProfile.ageVerificationMethod === 'document';
                  if (isRepeatEnrollment) {
                    setStudentView('cabinet');
                  } else {
                    setStudentView(ageAlreadySaved ? 'register' : 'age-verify');
                  }
                  scrollTop();
                }}
                onContinue={() => {
                  setStudentView('payment');
                  scrollTop();
                }}
              />
            )}

            {studentView === 'payment' && selectedGroup && (
              <BankPaymentPage
                group={selectedGroup}
                studentName={state.studentProfile.fullName || activeApplication.studentName}
                studentInn={state.studentProfile.inn || activeApplication.inn}
                onBack={() => {
                  setStudentView('courses');
                  scrollTop();
                }}
                onSubmitApplication={handleSubmitApplication}
              />
            )}

            {studentView === 'cabinet' && (
              <StudentCabinetPage
                allApplications={state.applications}
                activeApplication={activeApplication}
                onSelectApplication={(id) =>
                  setState((prev) => ({ ...prev, activeApplicationId: id }))
                }
                onEnrollNext={handleEnrollNextFromCabinet}
                onGoToHome={handleGoHome}
              />
            )}
          </>
        ) : adminView === 'applications' ? (
          <AdminApplicationsPage
            applications={state.applications}
            groups={state.groups}
            unknownPayments={getUnknownPayments(state.payments, state.applications)}
            lastMatchSummary={state.lastMatchSummary}
            onUploadPayments={handleUploadPayments}
            onLoadSampleStatement={handleLoadSampleStatement}
            onToggleAgeVerified={handleToggleAgeVerified}
            onSetEnrollmentStatus={handleSetEnrollmentStatus}
            onMarkCoursePassed={handleMarkCoursePassed}
            onOpenStudentCabinet={handleOpenStudentCabinetFromAdmin}
            onOpenGroups={() => {
              setAdminView('groups');
              scrollTop();
            }}
          />
        ) : (
          <AdminGroupsPage
            groups={state.groups}
            onSaveGroup={handleSaveGroup}
            onAddGroup={handleAddGroup}
            onBackToApplications={() => {
              setAdminView('applications');
              scrollTop();
            }}
          />
        )}
      </div>
    </div>
  );
}
