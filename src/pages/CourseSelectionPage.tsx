import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { StepProgress } from '../components/StepProgress';
import { CourseGroup } from '../types';
import { formatAgeRu, formatSeatsRu, formatSom } from '../utils/format';
import { isAgeSuitable, isGroupFull } from '../utils/groups';

interface CourseSelectionPageProps {
  groups: CourseGroup[];
  /** Группы, куда у ученика уже есть открытая заявка. */
  openGroupIds: string[];
  studentAge: number;
  studentName?: string;
  isRepeatEnrollment?: boolean;
  selectedGroupId: string;
  onSelectGroup: (groupId: string) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function CourseSelectionPage({
  groups,
  openGroupIds,
  studentAge,
  studentName,
  isRepeatEnrollment = false,
  selectedGroupId,
  onSelectGroup,
  onBack,
  onContinue,
}: CourseSelectionPageProps) {
  const [showError, setShowError] = useState(false);

  const suitableGroups = groups.filter((g) => isAgeSuitable(g, studentAge));
  const isAvailable = (g: CourseGroup) => !isGroupFull(g) && !openGroupIds.includes(g.id);
  const hasAvailable = suitableGroups.some(isAvailable);

  const requestedGroup = groups.find((g) => g.id === selectedGroupId);
  const canContinue =
    requestedGroup !== undefined &&
    isAgeSuitable(requestedGroup, studentAge) &&
    isAvailable(requestedGroup);
  const requestedLabel = requestedGroup ? `${requestedGroup.name} ${requestedGroup.level}` : '';
  const requestedProblem =
    !requestedGroup || canContinue
      ? null
      : !isAgeSuitable(requestedGroup, studentAge)
        ? `Группа «${requestedLabel}» не подходит по возрасту: она для ${requestedGroup.minAge}–${requestedGroup.maxAge} лет.`
        : openGroupIds.includes(requestedGroup.id)
          ? `В группу «${requestedLabel}» заявка уже отправлена.`
          : `В группе «${requestedLabel}» закончились места.`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canContinue) {
      setShowError(true);
      return;
    }
    onContinue();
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

        <h1 className="font-headline text-headline-lg text-light-primary">Выбор курса</h1>
        <StepProgress currentStep={3} />
      </section>

      {isRepeatEnrollment && studentName && (
        <div className="rounded-lg border border-light-outline-variant bg-light-primary-container/50 px-gutter-md py-3 font-body text-body-md text-light-on-primary-container">
          Повторная запись для <strong>{studentName}</strong>: личные данные уже заполнены, вводить
          их заново не нужно.
        </div>
      )}

      {requestedProblem && (
        <div
          role="status"
          className="rounded-lg bg-warning-container text-on-warning-container px-gutter-md py-3 font-body text-body-md"
        >
          {requestedProblem}
          {hasAvailable && ' Выберите другую группу.'}
        </div>
      )}

      {/* Course Options */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
        <fieldset className="flex flex-col gap-gutter-md">
          <legend className="font-body text-body-md text-light-on-surface-variant mb-2">
            {suitableGroups.length > 0
              ? `Подобраны группы для возраста: ${formatAgeRu(studentAge)}`
              : `Возраст: ${formatAgeRu(studentAge)}`}
          </legend>

          {!hasAvailable && (
            <p className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-lg font-body text-body-md text-light-on-surface-variant">
              Сейчас нет свободных групп для этого возраста. Свяжитесь со школой, чтобы узнать о
              новом наборе.
            </p>
          )}

          {suitableGroups.map((group) => {
            const freeSeats = Math.max(0, group.capacity - group.enrolled);
            const isFull = isGroupFull(group);
            const isDisabled = !isAvailable(group);
            const isSelected = group.id === selectedGroupId && !isDisabled;

            return (
              <label
                key={group.id}
                className={`flex items-start gap-gutter-md rounded-lg p-gutter-lg transition-colors ${
                  isDisabled
                    ? 'border border-light-outline-variant bg-light-surface-container/60 opacity-60 cursor-not-allowed'
                    : isSelected
                      ? 'border border-light-primary ring-1 ring-light-primary bg-light-surface-container-low cursor-pointer'
                      : 'border border-light-outline-variant bg-light-surface hover:border-light-primary cursor-pointer'
                }`}
              >
                <input
                  type="radio"
                  name="course"
                  value={group.id}
                  checked={isSelected}
                  disabled={isDisabled}
                  onChange={() => {
                    setShowError(false);
                    onSelectGroup(group.id);
                  }}
                  className="mt-1 h-5 w-5 border-light-outline accent-light-primary focus:ring-light-primary shrink-0"
                />
                <div className="flex-1 flex flex-col gap-gutter-sm min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-title text-title-lg text-light-primary">
                      {group.name}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-0.5 font-body text-label-md shrink-0">
                      {group.level}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {group.days}, {group.startTime} – {group.endTime}
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
                    <span className="font-title text-title-md text-light-on-surface tabular-nums">
                      {formatSom(group.price)} за курс
                    </span>
                    <span
                      className={`font-body text-label-md tabular-nums ${
                        isFull ? 'text-light-error' : 'text-light-primary'
                      }`}
                    >
                      {openGroupIds.includes(group.id)
                        ? 'Заявка отправлена'
                        : isFull
                          ? 'Мест нет'
                          : formatSeatsRu(freeSeats)}
                    </span>
                  </div>
                </div>
              </label>
            );
          })}
        </fieldset>

        {showError && !canContinue && (
          <p role="alert" className="font-body text-label-sm text-light-error">
            Выберите группу, чтобы перейти к оплате.
          </p>
        )}

        {/* Main Button */}
        <button
          type="submit"
          disabled={!hasAvailable}
          className="disabled:opacity-60 disabled:cursor-not-allowed w-full inline-flex items-center justify-center rounded-md bg-light-secondary-container text-light-on-secondary-container px-gutter-xl py-4 font-body text-label-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
        >
          Перейти к оплате
        </button>
      </form>
    </main>
  );
}
