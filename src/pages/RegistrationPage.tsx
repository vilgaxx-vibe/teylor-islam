import { useState } from 'react';
import { ArrowLeft, Cake, Phone, Sparkles, Users } from 'lucide-react';
import { StepProgress } from '../components/StepProgress';
import { FICTIONAL_EXAMPLE_PROFILES } from '../data/initialData';
import { StudentProfile } from '../types';
import { formatAgeRu, parseKyrgyzInn } from '../utils/format';

interface RegistrationPageProps {
  profile: StudentProfile;
  existingInns: string[];
  onBack: () => void;
  onSubmit: (profile: StudentProfile, age: number) => void;
}

export function RegistrationPage({
  profile,
  existingInns,
  onBack,
  onSubmit,
}: RegistrationPageProps) {
  const [inn, setInn] = useState(profile.inn);
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [parentPhone, setParentPhone] = useState(profile.parentPhone);
  const [consent, setConsent] = useState(profile.consent);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [exampleIdx, setExampleIdx] = useState(0);

  const innResult = parseKyrgyzInn(inn);

  const handleFillExample = () => {
    const unused = FICTIONAL_EXAMPLE_PROFILES.find((p) => !existingInns.includes(p.inn));
    const sample = unused ?? FICTIONAL_EXAMPLE_PROFILES[exampleIdx % FICTIONAL_EXAMPLE_PROFILES.length];
    setExampleIdx((prev) => prev + 1);
    setInn(sample.inn);
    setFullName(sample.fullName);
    setPhone(sample.phone);
    setParentPhone(sample.parentPhone);
    setConsent(true);
    setErrors({});
  };

  const handleInnChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, 14);
    setInn(digitsOnly);
    if (errors.inn) {
      setErrors((prev) => ({ ...prev, inn: '' }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!innResult.valid || innResult.age === null) {
      nextErrors.inn = innResult.error ?? 'Введите корректный ИНН из 14 цифр.';
    }
    if (fullName.trim().length < 3 || fullName.trim().split(/\s+/).length < 2) {
      nextErrors.fullName = 'Укажите фамилию и имя ученика (минимум два слова).';
    }
    if (phone.replace(/\D/g, '').length < 9) {
      nextErrors.phone = 'Введите корректный номер телефона ученика.';
    }
    if (parentPhone.replace(/\D/g, '').length < 9) {
      nextErrors.parentPhone = 'Введите корректный номер телефона родителя.';
    }
    if (!consent) {
      nextErrors.consent = 'Поставьте галочку согласия на обработку данных для продолжения.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const sameInn = inn === profile.inn;
    onSubmit(
      {
        inn,
        fullName: fullName.trim(),
        phone: phone.trim(),
        parentPhone: parentPhone.trim(),
        parentName: sameInn ? profile.parentName : undefined,
        consent,
        ageVerificationMethod: sameInn ? profile.ageVerificationMethod : 'none',
      },
      innResult.age!
    );
  };

  return (
    <main className="flex-1 max-w-xl w-full mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Back link & title */}
      <section className="flex flex-col gap-gutter-lg">
        <button
          type="button"
          onClick={onBack}
          className="self-start inline-flex items-center gap-2 text-light-primary hover:opacity-80 transition-opacity whitespace-nowrap"
        >
          <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="font-body text-label-md">Назад</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h1 className="font-headline text-headline-lg text-light-primary">
            Регистрация ученика
          </h1>
          <button
            type="button"
            onClick={handleFillExample}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-md border border-light-primary bg-light-surface text-light-primary px-3.5 py-2 font-body text-label-md hover:bg-light-primary-container transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Заполнить примером</span>
          </button>
        </div>

        <StepProgress currentStep={1} />
      </section>

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-lg">
        {/* ИНН ученика */}
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-2">
            <span className="font-body text-label-lg text-light-on-surface">
              ИНН ученика (14 цифр, вымышленный)
            </span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={14}
              value={inn}
              onChange={(e) => handleInnChange(e.target.value)}
              placeholder="21405201200481"
              aria-describedby="inn-feedback"
              aria-invalid={Boolean(errors.inn)}
              className={`w-full rounded border bg-light-surface px-4 py-3.5 font-mono text-mono-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-2 focus:outline-none tabular-nums ${
                errors.inn
                  ? 'border-light-error focus:border-light-error focus:ring-light-error/20'
                  : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary/20'
              }`}
            />
          </label>

          {innResult.valid && innResult.age !== null ? (
            <div
              id="inn-feedback"
              className="inline-flex items-center gap-2 self-start rounded-md bg-light-primary-container text-light-on-primary-container px-3 py-1.5"
            >
              <Cake className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-body text-label-md tabular-nums">
                Возраст: {formatAgeRu(innResult.age)}
              </span>
              {innResult.birthDate && (
                <span className="font-body text-label-sm text-light-on-primary-container/80 tabular-nums">
                  ({innResult.birthDate})
                </span>
              )}
            </div>
          ) : errors.inn ? (
            <p id="inn-feedback" role="alert" className="font-body text-label-sm text-light-error">
              {errors.inn}
            </p>
          ) : inn.length > 0 ? (
            <p
              id="inn-feedback"
              className="font-body text-label-sm text-light-on-surface-variant"
            >
              {innResult.error}
            </p>
          ) : (
            <p
              id="inn-feedback"
              className="font-body text-label-sm text-light-on-surface-variant"
            >
              Формат: 1-я цифра (1 или 2), затем дата рождения ДДММГГГГ и 5 цифр.
            </p>
          )}
        </div>

        {/* Фамилия и имя */}
        <label className="flex flex-col gap-2">
          <span className="font-body text-label-lg text-light-on-surface">Фамилия и имя</span>
          <input
            type="text"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
            }}
            aria-invalid={Boolean(errors.fullName)}
            placeholder="Например, Садыков Амир"
            className={`w-full rounded border bg-light-surface px-4 py-3.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-2 focus:outline-none ${
              errors.fullName
                ? 'border-light-error focus:border-light-error focus:ring-light-error/20'
                : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary/20'
            }`}
          />
          {errors.fullName && (
            <span role="alert" className="font-body text-label-sm text-light-error">
              {errors.fullName}
            </span>
          )}
        </label>

        {/* Телефон */}
        <label className="flex flex-col gap-2">
          <span className="font-body text-label-lg text-light-on-surface">Телефон</span>
          <div className="relative flex items-center">
            <Phone
              aria-hidden="true"
              className="w-5 h-5 absolute left-4 text-light-on-surface-variant pointer-events-none"
            />
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
              }}
              aria-invalid={Boolean(errors.phone)}
              placeholder="+996 555 001 122"
              className={`w-full rounded border bg-light-surface pl-12 pr-4 py-3.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-2 focus:outline-none tabular-nums ${
                errors.phone
                  ? 'border-light-error focus:border-light-error focus:ring-light-error/20'
                  : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary/20'
              }`}
            />
          </div>
          {errors.phone && (
            <span role="alert" className="font-body text-label-sm text-light-error">
              {errors.phone}
            </span>
          )}
        </label>

        {/* Телефон родителя */}
        <label className="flex flex-col gap-2">
          <span className="font-body text-label-lg text-light-on-surface">Телефон родителя</span>
          <div className="relative flex items-center">
            <Users
              aria-hidden="true"
              className="w-5 h-5 absolute left-4 text-light-on-surface-variant pointer-events-none"
            />
            <input
              type="tel"
              inputMode="tel"
              value={parentPhone}
              onChange={(e) => {
                setParentPhone(e.target.value);
                if (errors.parentPhone) setErrors((prev) => ({ ...prev, parentPhone: '' }));
              }}
              aria-invalid={Boolean(errors.parentPhone)}
              placeholder="+996 700 003 344"
              className={`w-full rounded border bg-light-surface pl-12 pr-4 py-3.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-2 focus:outline-none tabular-nums ${
                errors.parentPhone
                  ? 'border-light-error focus:border-light-error focus:ring-light-error/20'
                  : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary/20'
              }`}
            />
          </div>
          {errors.parentPhone && (
            <span role="alert" className="font-body text-label-sm text-light-error">
              {errors.parentPhone}
            </span>
          )}
        </label>

        {/* Согласие */}
        <div className="flex flex-col gap-1.5">
          <label
            className={`flex items-start gap-3 rounded-md bg-light-surface-container-low p-gutter-md border cursor-pointer ${
              errors.consent ? 'border-light-error' : 'border-light-outline-variant'
            }`}
          >
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (errors.consent) setErrors((prev) => ({ ...prev, consent: '' }));
              }}
              className="mt-0.5 h-5 w-5 rounded-sm border-light-outline accent-light-primary focus:ring-light-primary"
            />
            <span className="font-body text-body-md text-light-on-surface">
              Согласен на обработку персональных данных (демо-режим)
            </span>
          </label>
          {errors.consent && (
            <span role="alert" className="font-body text-label-sm text-light-error">
              {errors.consent}
            </span>
          )}
        </div>

        {/* Main Button */}
        <button
          type="submit"
          className="w-full inline-flex items-center justify-center rounded-md bg-light-secondary-container text-light-on-secondary-container px-gutter-xl py-4 font-body text-label-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
        >
          Продолжить
        </button>
      </form>
    </main>
  );
}
