import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { StepProgress } from '../components/StepProgress';
import { AgeVerificationMethod, StudentProfile } from '../types';
import { formatAgeRu, parseKyrgyzInn } from '../utils/format';

type SimErrorType = 'mismatch' | 'unavailable';
type SimResultState = 'idle' | 'matched' | 'mismatch' | 'unavailable';

interface AgeVerificationPageProps {
  profile: StudentProfile;
  onBack: () => void;
  onContinue: (method: AgeVerificationMethod, parentName?: string) => void;
}

export function AgeVerificationPage({
  profile,
  onBack,
  onContinue,
}: AgeVerificationPageProps) {
  const innInfo = parseKyrgyzInn(profile.inn);
  const age = innInfo.age ?? 14;
  const birthDate = innInfo.birthDate ?? '14.05.2012';
  const isUnder14 = age < 14;

  const [parentName, setParentName] = useState(profile.parentName ?? '');
  const [parentError, setParentError] = useState('');
  const [showErrorDemo, setShowErrorDemo] = useState(false);
  const [errorMode, setErrorMode] = useState<SimErrorType>('mismatch');

  const [modalOpen, setModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SimResultState>(
    profile.ageVerificationMethod === 'tunduk' ? 'matched' : 'idle'
  );

  const handleOpenSimulation = () => {
    if (isUnder14 && parentName.trim().length < 2) {
      setParentError('Укажите имя родителя, который подтверждает возраст ученика.');
      return;
    }
    setParentError('');
    setIsLoading(false);
    setModalOpen(true);
  };

  const handleAllow = () => {
    setIsLoading(true);
    window.setTimeout(() => {
      setIsLoading(false);
      setModalOpen(false);
      if (showErrorDemo) {
        setResult(errorMode);
      } else {
        setResult('matched');
      }
    }, 1000);
  };

  const handleContinueAfterTunduk = () => {
    onContinue('tunduk', isUnder14 ? parentName.trim() : undefined);
  };

  const handleContinueByAdmin = () => {
    onContinue('none', isUnder14 && parentName.trim() ? parentName.trim() : undefined);
  };

  return (
    <main className="flex-1 max-w-xl w-full mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Header & Progress */}
      <section className="flex flex-col gap-gutter-lg">
        <button
          type="button"
          onClick={onBack}
          className="self-start inline-flex items-center gap-2 text-light-primary hover:opacity-80 transition-opacity whitespace-nowrap"
        >
          <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="font-body text-label-md">Назад</span>
        </button>

        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-light-primary">
            Подтверждение возраста через Тундук
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Возраст по ИНН: <strong className="text-light-on-surface tabular-nums">{formatAgeRu(age)}</strong> ({birthDate})
          </p>
        </div>

        <StepProgress currentStep={2} />
      </section>

      {/* Under-14 Parent Confirmation Block */}
      {isUnder14 && (
        <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center gap-2 text-light-primary">
            <UserCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="font-title text-title-md">Подтверждает родитель</span>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-md text-light-on-surface">Имя родителя</span>
            <input
              type="text"
              value={parentName}
              onChange={(e) => {
                setParentName(e.target.value);
                if (parentError) setParentError('');
              }}
              placeholder="Например, Сулайманова Гульмира"
              aria-invalid={Boolean(parentError)}
              className={`w-full rounded border bg-light-surface px-4 py-3 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-2 focus:outline-none ${
                parentError
                  ? 'border-light-error focus:border-light-error focus:ring-light-error/20'
                  : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary/20'
              }`}
            />
            {parentError && (
              <span role="alert" className="font-body text-label-sm text-light-error">
                {parentError}
              </span>
            )}
          </label>
        </section>
      )}

      {/* Simulation Options */}
      <section className="rounded-lg border border-light-outline-variant bg-light-surface p-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-col gap-2">
          <p className="font-body text-body-md text-light-on-surface">
            Выберите удобный способ подтверждения возраста ученика.
          </p>
          <p className="font-body text-label-sm text-light-on-surface-variant">
            Имитация. Настоящий Тундук не подключён. Пароль и SMS-код не запрашиваются.
          </p>
        </div>

        {/* Result feedback */}
        {result === 'matched' && (
          <div
            role="status"
            className="rounded-lg bg-success-container text-on-success-container px-gutter-md py-3.5 flex items-center gap-2.5 font-body text-label-lg"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Возраст подтверждён (демо)</span>
          </div>
        )}

        {result === 'mismatch' && (
          <div
            role="alert"
            className="rounded-lg bg-light-error-container text-light-on-error-container px-gutter-md py-3.5 flex items-start gap-2.5 font-body text-label-md"
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>Данные не совпали, обратитесь к администратору</span>
          </div>
        )}

        {result === 'unavailable' && (
          <div
            role="alert"
            className="rounded-lg bg-light-error-container text-light-on-error-container px-gutter-md py-3.5 flex items-start gap-2.5 font-body text-label-md"
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>Сервис недоступен. Вы можете продолжить с подтверждением у администратора.</span>
          </div>
        )}

        {/* Option 1: Tunduk demo button OR Continue if matched */}
        {result === 'matched' ? (
          <button
            type="button"
            onClick={handleContinueAfterTunduk}
            className="w-full inline-flex items-center justify-center rounded-md bg-light-secondary-container text-light-on-secondary-container px-gutter-xl py-4 font-body text-label-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
          >
            Продолжить к выбору курса
          </button>
        ) : (
          <button
            type="button"
            onClick={handleOpenSimulation}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-light-secondary-container text-light-on-secondary-container px-gutter-xl py-4 font-body text-label-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
          >
            <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Подтвердить через Тундук (демо)</span>
          </button>
        )}

        {/* Option 2: Admin document confirmation */}
        <div className="text-center border-t border-light-outline-variant pt-gutter-md">
          <button
            type="button"
            onClick={handleContinueByAdmin}
            className="font-body text-label-md text-light-primary hover:underline underline-offset-4"
          >
            Подтвердить у администратора по документу
          </button>
        </div>
      </section>

      {/* Demo error switch */}
      <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-3.5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <label htmlFor="show-error-switch" className="font-body text-label-md text-light-on-surface cursor-pointer">
            Показать ошибку
          </label>
          <input
            id="show-error-switch"
            type="checkbox"
            checked={showErrorDemo}
            onChange={(e) => {
              setShowErrorDemo(e.target.checked);
              if (result !== 'matched') setResult('idle');
            }}
            className="h-4 w-4 rounded-sm border-light-outline accent-light-primary focus:ring-light-primary cursor-pointer"
          />
        </div>

        {showErrorDemo && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-light-surface border border-light-outline-variant">
            <button
              type="button"
              onClick={() => {
                setErrorMode('mismatch');
                setResult('idle');
              }}
              className={`rounded-sm px-3 py-1.5 font-body text-label-sm transition-colors ${
                errorMode === 'mismatch'
                  ? 'bg-light-primary-container text-light-primary font-bold'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Данные не совпали
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMode('unavailable');
                setResult('idle');
              }}
              className={`rounded-sm px-3 py-1.5 font-body text-label-sm transition-colors ${
                errorMode === 'unavailable'
                  ? 'bg-light-primary-container text-light-primary font-bold'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Сервис недоступен
            </button>
          </div>
        )}
      </section>

      {/* Simulated consent modal in Taylor Institute's own style */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-background/40 px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tunduk-sim-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isLoading) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-light-outline-variant bg-light-surface p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="font-body text-label-sm text-warning font-bold">
                  Имитация. Настоящий Тундук не подключён
                </span>
                <h2
                  id="tunduk-sim-title"
                  className="font-headline text-headline-md text-light-primary"
                >
                  Передача данных в школу
                </h2>
              </div>
              {!isLoading && (
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Закрыть окно"
                  className="w-9 h-9 rounded-sm inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
            </div>

            {isLoading ? (
              <div className="py-8 flex flex-col items-center justify-center gap-3 text-center">
                <Loader2
                  className="w-8 h-8 text-light-primary animate-spin"
                  aria-hidden="true"
                />
                <span className="font-body text-body-md text-light-on-surface">
                  Проверяем дату рождения и ИНН…
                </span>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  <p className="font-body text-label-md text-light-on-surface-variant">
                    Какие данные получит школа Taylor Institute:
                  </p>
                  <dl className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-3">
                    <div className="flex flex-col gap-0.5">
                      <dt className="font-body text-label-sm text-light-on-surface-variant">
                        Фамилия и имя
                      </dt>
                      <dd className="font-title text-title-md text-light-on-surface">
                        {profile.fullName || 'Садыков Амир'}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <dt className="font-body text-label-sm text-light-on-surface-variant">
                        Дата рождения
                      </dt>
                      <dd className="font-body text-body-md text-light-on-surface tabular-nums">
                        {birthDate} ({formatAgeRu(age)})
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <dt className="font-body text-label-sm text-light-on-surface-variant">
                        ИНН
                      </dt>
                      <dd className="font-mono text-mono-md text-light-primary tabular-nums">
                        {profile.inn}
                      </dd>
                    </div>
                    {isUnder14 && parentName.trim() && (
                      <div className="flex flex-col gap-0.5 border-t border-light-outline-variant pt-2.5">
                        <dt className="font-body text-label-sm text-light-on-surface-variant">
                          Подтверждает родитель
                        </dt>
                        <dd className="font-body text-body-md text-light-on-surface">
                          {parentName.trim()}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="inline-flex items-center justify-center rounded-md border border-light-primary bg-light-surface text-light-primary px-gutter-md py-3 font-body text-label-lg hover:bg-light-primary-container transition-colors"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={handleAllow}
                    className="inline-flex items-center justify-center rounded-md bg-light-secondary-container text-light-on-secondary-container px-gutter-md py-3 font-body text-label-lg hover:opacity-90 transition-opacity"
                  >
                    Разрешить
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
