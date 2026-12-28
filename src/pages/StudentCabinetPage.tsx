import {
  BadgeCheck,
  Check,
  Clock,
  Hourglass,
  Landmark,
  Lock,
  User,
  XCircle,
} from 'lucide-react';
import { Application } from '../types';
import { extractFirstName, formatSom, maskInn } from '../utils/format';

interface StudentCabinetPageProps {
  allApplications: Application[];
  activeApplication: Application;
  onSelectApplication: (applicationId: string) => void;
  onEnrollNext: () => void;
  onGoToHome: () => void;
}

export function StudentCabinetPage({
  allApplications,
  activeApplication,
  onSelectApplication,
  onEnrollNext,
  onGoToHome,
}: StudentCabinetPageProps) {
  const firstName = extractFirstName(activeApplication.studentName);
  const { paymentStatus, enrollmentStatus, coursePassed } = activeApplication;

  const isPaymentFound = paymentStatus === 'paid' || paymentStatus === 'pending';
  const isConfirmed = enrollmentStatus === 'confirmed' || enrollmentStatus === 'passed' || coursePassed;
  const isRejected = enrollmentStatus === 'rejected';

  const statusBadge = coursePassed
    ? {
        bg: 'bg-success-container text-on-success-container',
        label: 'Курс сдан',
        icon: BadgeCheck,
      }
    : isConfirmed
      ? {
          bg: 'bg-success-container text-on-success-container',
          label: 'Подтверждено',
          icon: BadgeCheck,
        }
      : isRejected
        ? {
            bg: 'bg-light-error-container text-light-on-error-container',
            label: 'Заявка отклонена',
            icon: XCircle,
          }
        : paymentStatus === 'paid'
          ? {
              bg: 'bg-light-primary-container text-light-on-primary-container',
              label: 'Оплачено · ждёт подтверждения',
              icon: Hourglass,
            }
          : paymentStatus === 'pending'
            ? {
                bg: 'bg-warning-container text-on-warning-container',
                label: 'Нужно проверить оплату',
                icon: Hourglass,
              }
            : {
                bg: 'bg-warning-container text-on-warning-container',
                label: 'Ожидает оплаты',
                icon: Clock,
              };

  const BadgeIcon = statusBadge.icon;

  const studentOtherApps = allApplications.filter(
    (a) => a.inn === activeApplication.inn && a.id !== activeApplication.id
  );

  // Deduplicated students list for demo preview switcher
  const demoStudents: Application[] = [];
  const seen = new Set<string>();
  for (const app of allApplications) {
    if (!seen.has(app.inn)) {
      seen.add(app.inn);
      demoStudents.push(app);
    }
  }

  return (
    <main className="flex-1 max-w-3xl w-full mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Greeting + Demo student switcher */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div
            role="img"
            aria-label="Аватар ученика"
            className="w-14 h-14 rounded-full bg-light-surface-container border border-light-outline-variant flex items-center justify-center text-light-primary shrink-0"
          >
            <User className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-lg text-light-primary">
              Здравствуйте, {firstName}!
            </h1>
            <span className="font-body text-body-md text-light-on-surface-variant">
              Личный кабинет ученика · ИНН{' '}
              <span className="font-mono tabular-nums">{maskInn(activeApplication.inn)}</span>
            </span>
          </div>
        </div>

        <label className="flex flex-col gap-1 sm:min-w-[210px]">
          <span className="font-body text-label-sm text-light-on-surface-variant">
            Показать ученика (демо):
          </span>
          <select
            value={demoStudents.find((a) => a.inn === activeApplication.inn)?.id}
            onChange={(e) => onSelectApplication(e.target.value)}
            className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-label-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
          >
            {demoStudents.map((app) => (
              <option key={app.id} value={app.id}>
                {app.studentName} ({app.courseLevel})
              </option>
            ))}
          </select>
        </label>
      </section>

      {/* Current Course Card + Timeline */}
      <section
        key={activeApplication.id}
        className="flex flex-col gap-gutter-lg animate-notice-enter"
      >
        <article className="flex flex-col gap-gutter-lg rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-lg">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <span className="font-body text-label-md text-light-on-surface-variant">
                Текущий курс
              </span>
              <h2 className="font-title text-title-lg text-light-primary">
                {activeApplication.courseLabel.replace(` ${activeApplication.courseLevel}`, '')} ·
                Уровень {activeApplication.courseLevel}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant flex items-center gap-2">
                <Clock className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                <span>
                  {activeApplication.scheduleLabel} · {formatSom(activeApplication.amountDue)}
                </span>
              </p>
            </div>

            <span
              role="status"
              className={`self-start inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-body text-label-md shrink-0 whitespace-nowrap ${statusBadge.bg}`}
            >
              <BadgeIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{statusBadge.label}</span>
            </span>
          </div>

          {activeApplication.paymentReason && (
            <div className="rounded-md bg-warning-container text-on-warning-container px-4 py-2.5 font-body text-label-md">
              Причина проверки: {activeApplication.paymentReason}
            </div>
          )}

          {/* Required Status Timeline */}
          <div className="border-t border-light-outline-variant pt-gutter-lg flex flex-col gap-gutter-md">
            <h3 className="font-body text-label-lg text-light-on-surface">Статус записи</h3>

            <ol className="flex flex-col gap-gutter-md">
              {/* 1. Заявка отправлена */}
              <li className="flex items-center gap-gutter-md">
                <div className="w-9 h-9 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                  <Check className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col">
                  <span className="font-title text-title-md text-light-on-surface">
                    Заявка отправлена
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Данные ученика сохранены
                  </span>
                </div>
              </li>

              {/* 2. Оплата найдена */}
              <li className="flex items-center gap-gutter-md">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    paymentStatus === 'paid'
                      ? 'bg-success-container text-on-success-container'
                      : paymentStatus === 'pending'
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-light-surface border border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  {paymentStatus === 'paid' ? (
                    <Check className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Landmark className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span
                    className={`font-title text-title-md ${
                      isPaymentFound ? 'text-light-on-surface' : 'text-light-on-surface-variant'
                    }`}
                  >
                    Оплата найдена
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    {paymentStatus === 'paid'
                      ? `Поступило ${formatSom(activeApplication.amountPaid)}`
                      : paymentStatus === 'pending'
                        ? 'Платёж найден, администратор проверяет детали'
                        : 'Оплата пока не поступила в банковскую выписку'}
                  </span>
                </div>
              </li>

              {/* 3. Подтверждено */}
              <li className="flex items-center gap-gutter-md">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    isConfirmed
                      ? 'bg-success-container text-on-success-container'
                      : isRejected
                        ? 'bg-light-error-container text-light-on-error-container'
                        : 'bg-light-surface border border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  {isRejected ? (
                    <XCircle className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <BadgeCheck className="w-5 h-5" aria-hidden="true" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span
                    className={`font-title text-title-md ${
                      isConfirmed
                        ? 'text-light-on-surface'
                        : isRejected
                          ? 'text-light-error'
                          : 'text-light-on-surface-variant'
                    }`}
                  >
                    Подтверждено
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    {coursePassed
                      ? 'Текущий курс сдан — доступен следующий уровень'
                      : isConfirmed
                        ? 'Место в группе закреплено за вами'
                        : isRejected
                          ? 'Администратор отклонил заявку — свяжитесь со школой'
                          : 'После сверки возраста и оплаты администратор подтвердит запись'}
                  </span>
                </div>
              </li>
            </ol>
          </div>
        </article>

        {/* Next Course Card — unlocked ONLY after school marks current course as passed */}
        <article
          className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-lg rounded-lg border p-gutter-lg ${
            coursePassed
              ? 'border-light-primary bg-light-surface'
              : 'border-light-outline-variant bg-light-surface-container-low/60'
          }`}
        >
          <div className="flex flex-col gap-1">
            <h2 className="font-title text-title-lg text-light-primary">Следующий курс</h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              {coursePassed
                ? 'Ваши данные уже заполнены. Запись на следующий уровень займёт одну минуту — анкету заполнять не нужно.'
                : 'Запись откроется после того, как школа отметит текущий курс как «Курс сдан» в панели администратора.'}
            </p>
          </div>

          <button
            type="button"
            disabled={!coursePassed}
            onClick={onEnrollNext}
            className={`w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 rounded-md px-gutter-xl py-3.5 font-body text-label-lg whitespace-nowrap transition-opacity ${
              coursePassed
                ? 'bg-light-secondary-container text-light-on-secondary-container hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2'
                : 'bg-light-surface-container-high text-light-on-surface-variant cursor-not-allowed'
            }`}
          >
            {!coursePassed && <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />}
            <span>Записаться</span>
          </button>
        </article>

        {studentOtherApps.length > 0 && (
          <section className="flex flex-col gap-3">
            <h3 className="font-title text-title-md text-light-primary">История заявок</h3>
            <div className="rounded-lg border border-light-outline-variant bg-light-surface divide-y divide-light-outline-variant">
              {studentOtherApps.map((app) => (
                <div
                  key={app.id}
                  className="px-gutter-md py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex flex-col">
                    <span className="font-title text-label-lg text-light-on-surface">
                      {app.courseLabel}
                    </span>
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      {app.scheduleLabel} · {formatSom(app.amountDue)}
                    </span>
                  </div>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    {app.coursePassed
                      ? 'Курс сдан'
                      : app.enrollmentStatus === 'confirmed'
                        ? 'Подтверждено'
                        : app.enrollmentStatus === 'rejected'
                          ? 'Отклонено'
                          : 'На проверке'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        <div>
          <button
            type="button"
            onClick={onGoToHome}
            className="font-body text-label-md text-light-primary hover:underline underline-offset-4"
          >
            ← Вернуться на главную
          </button>
        </div>
      </section>
    </main>
  );
}
