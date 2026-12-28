import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FolderOpen,
  GraduationCap,
  Hourglass,
  Search,
  Upload,
  XCircle,
} from 'lucide-react';
import { SAMPLE_BANK_PAYMENTS } from '../data/initialData';
import {
  Application,
  BankPaymentRecord,
  CourseGroup,
  EnrollmentStatus,
  MatchSummary,
  PaymentStatus,
  UnknownPayment,
} from '../types';
import { downloadSampleExcelTemplate, readBankStatementXlsx } from '../utils/excelReconcile';
import { formatAgeRu, formatSom, maskInn, maskInnInText } from '../utils/format';
import { isGroupFull } from '../utils/groups';

interface AdminApplicationsPageProps {
  applications: Application[];
  groups: CourseGroup[];
  unknownPayments: UnknownPayment[];
  lastMatchSummary: MatchSummary | null;
  onUploadPayments: (payments: BankPaymentRecord[], fileName: string) => void;
  onLoadSampleStatement: () => void;
  onToggleAgeVerified: (applicationId: string) => void;
  onSetEnrollmentStatus: (applicationId: string, status: EnrollmentStatus) => void;
  onMarkCoursePassed: (applicationId: string) => void;
  onOpenStudentCabinet: (applicationId: string) => void;
  onOpenGroups: () => void;
}

export function AdminApplicationsPage({
  applications,
  groups,
  unknownPayments,
  lastMatchSummary,
  onUploadPayments,
  onLoadSampleStatement,
  onToggleAgeVerified,
  onSetEnrollmentStatus,
  onMarkCoursePassed,
  onOpenStudentCabinet,
  onOpenGroups,
}: AdminApplicationsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | ''>('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const countPaid = applications.filter((a) => a.paymentStatus === 'paid').length;
  const countPending = applications.filter((a) => a.paymentStatus === 'pending').length;
  const countUnpaid = applications.filter((a) => a.paymentStatus === 'unpaid').length;

  const courseOptions = Array.from(
    new Set([
      ...groups.map((g) => `${g.name} ${g.level}`),
      ...applications.map((a) => a.courseLabel),
    ])
  );

  const filteredApplications = applications.filter((app) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      app.studentName.toLowerCase().includes(q) ||
      app.inn.includes(q) ||
      maskInn(app.inn).toLowerCase().includes(q) ||
      app.courseLabel.toLowerCase().includes(q);
    const matchesCourse = !courseFilter || app.courseLabel === courseFilter;
    const matchesStatus = !statusFilter || app.paymentStatus === statusFilter;
    return matchesSearch && matchesCourse && matchesStatus;
  });

  const handleFile = async (file: File) => {
    setUploadError(null);
    setIsParsing(true);
    try {
      const records = await readBankStatementXlsx(file);
      onUploadPayments(records, file.name);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Не удалось прочитать файл. Загрузите файл формата .xlsx.'
      );
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const toggleStatusFilter = (status: PaymentStatus) => {
    setStatusFilter((prev) => (prev === status ? '' : status));
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Page Title */}
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-light-primary">
            Панель администратора
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Сверка банковских поступлений по ИНН, проверка возраста и подтверждение записи.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenGroups}
          className="md:hidden self-start inline-flex items-center justify-center rounded-md border border-light-primary bg-light-surface text-light-primary px-4 py-2 font-body text-label-md whitespace-nowrap"
        >
          Группы и расписание
        </button>
      </section>

      {/* Excel Upload Area */}
      <section aria-label="Загрузка выписки из банка" className="flex flex-col gap-3">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          className={`flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-lg rounded-xl border-2 border-dashed p-gutter-lg transition-colors ${
            isDragging
              ? 'border-light-primary bg-light-primary-container/60'
              : 'border-light-outline-variant bg-light-surface-container-low'
          }`}
        >
          <div className="flex items-start sm:items-center gap-gutter-md min-w-0">
            <div className="w-12 h-12 rounded-lg bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
              <Upload className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="font-title text-title-lg text-light-primary">
                {isParsing ? 'Читаем выписку…' : 'Загрузите Excel (.xlsx) из банка'}
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Столбцы: «Дата», «Сумма», «Назначение платежа». Файл читается только в браузере.
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <input
              ref={fileInputRef}
              id="bank-excel-upload"
              type="file"
              accept=".xlsx,.xls"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
            <button
              type="button"
              onClick={onLoadSampleStatement}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-light-primary bg-light-surface text-light-primary px-gutter-md py-3 font-body text-label-md hover:bg-light-primary-container transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Загрузить пример выписки</span>
            </button>
            <label
              htmlFor="bank-excel-upload"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-light-secondary-container text-light-on-secondary-container px-gutter-lg py-3 font-body text-label-md hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Выбрать .xlsx</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => downloadSampleExcelTemplate(SAMPLE_BANK_PAYMENTS)}
            className="font-body text-label-sm text-light-primary hover:underline underline-offset-4"
          >
            Скачать шаблон выписки .xlsx
          </button>

          {lastMatchSummary && (
            <div
              role="status"
              className="font-body text-label-sm text-light-on-surface-variant tabular-nums"
            >
              Файл <strong className="text-light-on-surface">{lastMatchSummary.fileName}</strong>{' '}
              обработан в {lastMatchSummary.processedAt}: точно — {lastMatchSummary.matchedExact},
              проверить — {lastMatchSummary.matchedReview}, неизвестных —{' '}
              {lastMatchSummary.unknownCount}
              {lastMatchSummary.skippedCount > 0 && (
                <>, уже загружены ранее — {lastMatchSummary.skippedCount}</>
              )}
              .
            </div>
          )}
        </div>

        {uploadError && (
          <p role="alert" className="font-body text-label-sm text-light-error px-1">
            {uploadError}
          </p>
        )}
      </section>

      {/* Three Counters */}
      <section
        aria-label="Сводка по оплатам"
        className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch"
      >
        <button
          type="button"
          onClick={() => toggleStatusFilter('paid')}
          className={`h-full rounded-lg border bg-light-surface p-gutter-lg flex items-center justify-between gap-gutter-md text-left transition-colors ${
            statusFilter === 'paid'
              ? 'border-success ring-1 ring-success'
              : 'border-light-outline-variant hover:border-success/60'
          }`}
        >
          <div className="flex flex-col gap-1">
            <span className="font-body text-label-md text-light-on-surface-variant">Оплачено</span>
            <span className="font-headline text-headline-lg text-success tabular-nums">
              {countPaid}
            </span>
          </div>
          <div className="w-11 h-11 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => toggleStatusFilter('pending')}
          className={`h-full rounded-lg border bg-light-surface p-gutter-lg flex items-center justify-between gap-gutter-md text-left transition-colors ${
            statusFilter === 'pending'
              ? 'border-warning ring-1 ring-warning'
              : 'border-light-outline-variant hover:border-warning/60'
          }`}
        >
          <div className="flex flex-col gap-1">
            <span className="font-body text-label-md text-light-on-surface-variant">
              Нужно проверить
            </span>
            <span className="font-headline text-headline-lg text-warning tabular-nums">
              {countPending}
            </span>
          </div>
          <div className="w-11 h-11 rounded-full bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
            <Hourglass className="w-5 h-5" aria-hidden="true" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => toggleStatusFilter('unpaid')}
          className={`h-full rounded-lg border bg-light-surface p-gutter-lg flex items-center justify-between gap-gutter-md text-left transition-colors ${
            statusFilter === 'unpaid'
              ? 'border-light-error ring-1 ring-light-error'
              : 'border-light-outline-variant hover:border-light-error/60'
          }`}
        >
          <div className="flex flex-col gap-1">
            <span className="font-body text-label-md text-light-on-surface-variant">
              Не оплачено
            </span>
            <span className="font-headline text-headline-lg text-light-error tabular-nums">
              {countUnpaid}
            </span>
          </div>
          <div className="w-11 h-11 rounded-full bg-light-error-container text-light-on-error-container flex items-center justify-center shrink-0">
            <XCircle className="w-5 h-5" aria-hidden="true" />
          </div>
        </button>
      </section>

      {/* Search & Course Filter */}
      <section className="flex flex-col gap-gutter-md">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-center">
          <label className="md:col-span-7 relative flex items-center">
            <Search
              className="w-5 h-5 absolute left-4 text-light-on-surface-variant pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по ученику или ИНН"
              className="w-full rounded border border-light-outline-variant bg-light-surface pl-12 pr-4 py-3 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>

          <label className="md:col-span-5 flex items-center gap-gutter-sm">
            <span className="font-body text-label-md text-light-on-surface-variant shrink-0">
              Курс:
            </span>
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="w-full rounded border border-light-outline-variant bg-light-surface px-4 py-3 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            >
              <option value="">Все курсы</option>
              {courseOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>

        {statusFilter && (
          <div className="flex items-center gap-2 font-body text-label-sm text-light-on-surface-variant">
            <span>
              Фильтр по оплате:{' '}
              <strong className="text-light-on-surface">
                {statusFilter === 'paid'
                  ? 'Оплачено'
                  : statusFilter === 'pending'
                    ? 'Нужно проверить'
                    : 'Не оплачено'}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setStatusFilter('')}
              className="text-light-primary hover:underline underline-offset-4"
            >
              Сбросить
            </button>
          </div>
        )}

        {/* Applications Table */}
        <div className="rounded-lg border border-light-outline-variant bg-light-surface overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th
                  scope="col"
                  className="px-gutter-md py-3.5 font-body text-label-md text-light-on-surface-variant whitespace-nowrap"
                >
                  Ученик
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-3.5 font-body text-label-md text-light-on-surface-variant whitespace-nowrap"
                >
                  ИНН
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-3.5 font-body text-label-md text-light-on-surface-variant whitespace-nowrap"
                >
                  Возраст
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-3.5 font-body text-label-md text-light-on-surface-variant whitespace-nowrap"
                >
                  Возраст подтверждён
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-3.5 font-body text-label-md text-light-on-surface-variant whitespace-nowrap"
                >
                  Курс
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-3.5 font-body text-label-md text-light-on-surface-variant whitespace-nowrap"
                >
                  Оплата
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-3.5 font-body text-label-md text-light-on-surface-variant whitespace-nowrap"
                >
                  Статус
                </th>
                <th
                  scope="col"
                  className="px-gutter-md py-3.5 font-body text-label-md text-light-on-surface-variant text-right whitespace-nowrap"
                >
                  Действия
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {filteredApplications.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-gutter-md py-10 text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    По выбранным фильтрам заявок не найдено.
                  </td>
                </tr>
              ) : (
                filteredApplications.map((app) => {
                  const isConfirmed =
                    app.enrollmentStatus === 'confirmed' ||
                    app.enrollmentStatus === 'passed' ||
                    app.coursePassed;
                  const isRejected = app.enrollmentStatus === 'rejected';
                  const isAgeConfirmed =
                    app.ageVerificationMethod === 'tunduk' ||
                    app.ageVerificationMethod === 'document';
                  const isPaymentChecked = app.paymentStatus === 'paid';
                  const group = groups.find((g) => g.id === app.groupId);
                  const hasSeat = !group || !isGroupFull(group);
                  const canConfirm =
                    isAgeConfirmed && isPaymentChecked && hasSeat && !isConfirmed;
                  const canMarkPassed = app.enrollmentStatus === 'confirmed';
                  const isAgeLocked =
                    app.ageVerificationMethod === 'document' &&
                    applications.some(
                      (a) =>
                        a.inn === app.inn &&
                        (a.enrollmentStatus === 'confirmed' || a.enrollmentStatus === 'passed')
                    );

                  const ageMethodLabel =
                    app.ageVerificationMethod === 'tunduk'
                      ? 'Тундук (демо)'
                      : app.ageVerificationMethod === 'document'
                        ? 'По документу'
                        : 'Не подтверждён';

                  const ageMethodStyle =
                    app.ageVerificationMethod === 'tunduk' ||
                    app.ageVerificationMethod === 'document'
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-light-surface-container text-light-on-surface-variant';

                  const confirmDisabledReason = isConfirmed
                    ? 'Запись уже подтверждена'
                    : !isAgeConfirmed
                      ? 'Сначала подтвердите возраст'
                      : !isPaymentChecked
                        ? 'Сначала проверьте оплату («Оплачено»)'
                        : !hasSeat
                          ? 'В группе нет свободных мест'
                          : undefined;

                  return (
                    <tr
                      key={app.id}
                      className="hover:bg-light-surface-container-low/60 transition-colors align-top"
                    >
                      <td className="px-gutter-md py-4 whitespace-nowrap">
                        <div className="flex flex-col gap-0.5">
                          <button
                            type="button"
                            onClick={() => onOpenStudentCabinet(app.id)}
                            className="text-left font-title text-title-md text-light-primary hover:underline underline-offset-4"
                          >
                            {app.studentName}
                          </button>
                          <span className="font-body text-label-sm text-light-on-surface-variant">
                            {app.coursePassed
                              ? 'Курс сдан'
                              : isConfirmed
                                ? 'Запись подтверждена'
                                : isRejected
                                  ? 'Заявка отклонена'
                                  : 'Ждёт решения администратора'}
                          </span>
                        </div>
                      </td>

                      <td className="px-gutter-md py-4 font-mono text-mono-md text-light-on-surface-variant tabular-nums whitespace-nowrap">
                        {maskInn(app.inn)}
                      </td>

                      <td className="px-gutter-md py-4 font-body text-body-md text-light-on-surface tabular-nums whitespace-nowrap">
                        {formatAgeRu(app.age)}
                      </td>

                      <td className="px-gutter-md py-4">
                        <div className="flex flex-col items-start gap-2 min-w-[175px]">
                          <span
                            className={`inline-flex items-center rounded-full px-3 py-1 transition-colors font-body text-label-sm whitespace-nowrap ${ageMethodStyle}`}
                          >
                            {ageMethodLabel}
                          </span>
                          {app.ageVerificationMethod !== 'tunduk' && (
                            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={app.ageVerificationMethod === 'document'}
                                disabled={isAgeLocked}
                                title={
                                  isAgeLocked
                                    ? 'Нельзя снять отметку: запись уже подтверждена'
                                    : undefined
                                }
                                onChange={() => onToggleAgeVerified(app.id)}
                                className="h-4 w-4 rounded-sm border-light-outline accent-light-primary focus:ring-light-primary shrink-0"
                              />
                              <span className="font-body text-label-sm text-light-on-surface leading-snug">
                                Возраст сверен с документом
                              </span>
                            </label>
                          )}
                        </div>
                      </td>

                      <td className="px-gutter-md py-4 font-body text-body-md text-light-on-surface whitespace-nowrap">
                        <div className="flex flex-col">
                          <span>{app.courseLabel}</span>
                          {!hasSeat && !isConfirmed && (
                            <span className="font-body text-label-sm text-light-error">
                              Мест нет
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-gutter-md py-4 font-body text-body-md text-light-on-surface tabular-nums whitespace-nowrap">
                        <div className="flex flex-col">
                          <span>{formatSom(app.amountPaid)}</span>
                          <span className="font-body text-label-sm text-light-on-surface-variant">
                            из {formatSom(app.amountDue)}
                          </span>
                        </div>
                      </td>

                      <td className="px-gutter-md py-4">
                        <div className="flex flex-col items-start gap-1 min-w-[160px]">
                          <span
                            className={`inline-flex items-center rounded-full px-3 py-1 transition-colors font-body text-label-md whitespace-nowrap ${
                              app.paymentStatus === 'paid'
                                ? 'bg-success-container text-on-success-container'
                                : app.paymentStatus === 'pending'
                                  ? 'bg-warning-container text-on-warning-container'
                                  : 'bg-light-error-container text-light-on-error-container'
                            }`}
                          >
                            {app.paymentStatus === 'paid'
                              ? 'Оплачено'
                              : app.paymentStatus === 'pending'
                                ? 'Нужно проверить'
                                : 'Не оплачено'}
                          </span>
                          {app.paymentReason && (
                            <span className="font-body text-label-sm text-warning leading-snug">
                              {app.paymentReason}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-gutter-md py-4 text-right whitespace-nowrap">
                        <div className="inline-flex flex-col sm:flex-row items-end sm:items-center justify-end gap-2">
                          {!app.coursePassed && (
                            <>
                              <button
                                type="button"
                                disabled={!canConfirm}
                                title={confirmDisabledReason}
                                onClick={() => onSetEnrollmentStatus(app.id, 'confirmed')}
                                className={`inline-flex items-center rounded-sm border px-3 py-1.5 font-body text-label-md transition-colors ${
                                  !canConfirm
                                    ? 'border-light-outline-variant bg-light-surface-container text-light-on-surface-variant opacity-60 cursor-not-allowed'
                                    : 'border-success bg-light-surface text-success hover:bg-success-container'
                                }`}
                              >
                                Подтвердить
                              </button>
                              <button
                                type="button"
                                disabled={isRejected}
                                onClick={() => onSetEnrollmentStatus(app.id, 'rejected')}
                                className={`inline-flex items-center rounded-sm border px-3 py-1.5 font-body text-label-md transition-colors ${
                                  isRejected
                                    ? 'border-light-outline-variant bg-light-surface-container text-light-on-surface-variant opacity-60 cursor-not-allowed'
                                    : 'border-light-error bg-light-surface text-light-error hover:bg-light-error-container'
                                }`}
                              >
                                Отклонить
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            disabled={!canMarkPassed}
                            title={
                              canMarkPassed || app.coursePassed
                                ? undefined
                                : 'Сначала подтвердите запись ученика'
                            }
                            onClick={() => onMarkCoursePassed(app.id)}
                            className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 font-body text-label-md transition-colors ${
                              app.coursePassed
                                ? 'border-light-outline-variant bg-success-container/50 text-on-success-container cursor-default'
                                : !canMarkPassed
                                  ? 'border-light-outline-variant bg-light-surface-container text-light-on-surface-variant opacity-60 cursor-not-allowed'
                                  : 'border-light-primary bg-light-surface text-light-primary hover:bg-light-primary-container'
                            }`}
                          >
                            <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Курс сдан</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <p className="font-body text-label-sm text-light-on-surface-variant">
          Кнопка «Подтвердить» работает, только когда возраст подтверждён («Тундук (демо)» или
          «По документу»), оплата проверена («Оплачено») и в группе есть место. «Курс сдан» — только
          для подтверждённых заявок.
        </p>
      </section>

      {/* Separate list: Неизвестные платежи */}
      <section aria-label="Неизвестные платежи" className="flex flex-col gap-gutter-md">
        <div className="flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 text-warning shrink-0" aria-hidden="true" />
          <h2 className="font-headline text-headline-md text-light-primary">
            Неизвестные платежи ({unknownPayments.length})
          </h2>
        </div>

        {unknownPayments.length === 0 ? (
          <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-lg font-body text-body-md text-light-on-surface-variant">
            Здесь появятся платежи из выписки, в назначении которых нет известного 14-значного ИНН.
            Нажмите «Загрузить пример выписки» выше, чтобы увидеть работу сверки.
          </div>
        ) : (
          <div className="animate-notice-enter rounded-lg border border-light-outline-variant bg-light-surface overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th
                    scope="col"
                    className="px-gutter-md py-3.5 font-body text-label-md text-light-on-surface-variant whitespace-nowrap"
                  >
                    Дата
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-3.5 font-body text-label-md text-light-on-surface-variant whitespace-nowrap"
                  >
                    Сумма
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-3.5 font-body text-label-md text-light-on-surface-variant"
                  >
                    Назначение платежа
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-md py-3.5 font-body text-label-md text-light-on-surface-variant whitespace-nowrap"
                  >
                    Причина
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {unknownPayments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-light-surface-container-low/60">
                    <td className="px-gutter-md py-4 font-body text-body-md text-light-on-surface tabular-nums whitespace-nowrap">
                      {payment.date}
                    </td>
                    <td className="px-gutter-md py-4 font-body text-body-md text-light-on-surface tabular-nums whitespace-nowrap">
                      {formatSom(payment.amount)}
                    </td>
                    <td className="px-gutter-md py-4 font-body text-body-md text-light-on-surface-variant min-w-[260px]">
                      {maskInnInText(payment.purpose)}
                    </td>
                    <td className="px-gutter-md py-4 font-body text-label-md text-warning whitespace-nowrap">
                      {payment.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
