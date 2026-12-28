import { useState } from 'react';
import { ArrowLeft, Check, Copy, Landmark } from 'lucide-react';
import { StepProgress } from '../components/StepProgress';
import { CourseGroup } from '../types';
import { BANK_DETAILS, formatSom } from '../utils/format';

interface BankPaymentPageProps {
  group: CourseGroup;
  studentName: string;
  studentInn: string;
  onBack: () => void;
  onSubmitApplication: () => void;
}

export function BankPaymentPage({
  group,
  studentName,
  studentInn,
  onBack,
  onSubmitApplication,
}: BankPaymentPageProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const effectiveName = studentName.trim() || 'Садыков Амир';
  const effectiveInn = studentInn.trim() || '21405201200991';
  const purpose = `Оплата за курс ${group.level}, ИНН ${effectiveInn}, ${effectiveName}`;

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1800);
    } catch {
      // Clipboard API may be unavailable in restricted sandboxes
    }
  };

  return (
    <main className="flex-1 max-w-xl w-full mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Title & Progress */}
      <section className="flex flex-col gap-gutter-lg">
        <button
          type="button"
          onClick={onBack}
          className="self-start inline-flex items-center gap-2 text-light-primary hover:opacity-80 transition-opacity whitespace-nowrap"
        >
          <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="font-body text-label-md">Назад</span>
        </button>

        <h1 className="font-headline text-headline-lg text-light-primary">Оплата через банк</h1>
        <StepProgress currentStep={4} />
      </section>

      {/* Order Summary */}
      <section className="flex flex-col gap-gutter-lg">
        <article className="flex flex-col gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-1 min-w-0">
              <span className="font-body text-label-md text-light-on-surface-variant">
                Выбранный курс
              </span>
              <h2 className="font-title text-title-lg text-light-primary">
                {group.name} · {group.level}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {group.days}, {group.startTime} – {group.endTime}
              </p>
            </div>
            <span className="font-title text-title-lg text-light-on-surface tabular-nums shrink-0">
              {formatSom(group.price)}
            </span>
          </div>
        </article>

        {/* Required payment instruction */}
        <p className="rounded-lg bg-light-primary-container text-light-on-primary-container px-gutter-md py-3.5 font-body text-body-md font-bold text-pretty">
          Оплатите через банк и укажите ИНН в назначении платежа
        </p>

        {/* Bank Transfer Details */}
        <article className="flex flex-col gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div className="flex items-center gap-2 text-light-primary">
            <Landmark className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h2 className="font-title text-title-lg text-light-primary">
              Реквизиты для перевода
            </h2>
          </div>

          <dl className="flex flex-col gap-gutter-md pt-2 border-t border-light-outline-variant">
            <div className="flex flex-col gap-0.5">
              <dt className="font-body text-label-sm text-light-on-surface-variant">Получатель</dt>
              <dd className="font-body text-body-md text-light-on-surface">
                {BANK_DETAILS.recipient}
              </dd>
            </div>

            <div className="flex flex-col gap-0.5">
              <dt className="font-body text-label-sm text-light-on-surface-variant">Банк</dt>
              <dd className="font-body text-body-md text-light-on-surface">{BANK_DETAILS.bank}</dd>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5 min-w-0">
                <dt className="font-body text-label-sm text-light-on-surface-variant">
                  Расчётный счёт
                </dt>
                <dd className="font-mono text-mono-md text-light-primary tabular-nums break-all">
                  {BANK_DETAILS.account}
                </dd>
              </div>
              <button
                type="button"
                onClick={() => copyValue('account', BANK_DETAILS.account)}
                aria-label="Скопировать расчётный счёт"
                className="inline-flex items-center gap-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 font-body text-label-sm text-light-primary hover:border-light-primary transition-colors shrink-0"
              >
                {copiedKey === 'account' ? (
                  <>
                    <Check className="w-4 h-4 text-success animate-notice-enter" aria-hidden="true" />
                    <span className="animate-notice-enter">Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Копировать</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5 min-w-0">
                <dt className="font-body text-label-sm text-light-on-surface-variant">
                  Назначение платежа
                </dt>
                <dd className="font-body text-body-md text-light-on-surface break-words">
                  {purpose}
                </dd>
              </div>
              <button
                type="button"
                onClick={() => copyValue('purpose', purpose)}
                aria-label="Скопировать назначение платежа"
                className="inline-flex items-center gap-1.5 rounded-sm border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 font-body text-label-sm text-light-primary hover:border-light-primary transition-colors shrink-0"
              >
                {copiedKey === 'purpose' ? (
                  <>
                    <Check className="w-4 h-4 text-success animate-notice-enter" aria-hidden="true" />
                    <span className="animate-notice-enter">Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Копировать</span>
                  </>
                )}
              </button>
            </div>
          </dl>
        </article>

        {/* Main Button */}
        <button
          type="button"
          onClick={onSubmitApplication}
          className="w-full inline-flex items-center justify-center rounded-md bg-light-secondary-container text-light-on-secondary-container px-gutter-xl py-4 font-body text-label-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
        >
          Отправить заявку
        </button>
      </section>
    </main>
  );
}
