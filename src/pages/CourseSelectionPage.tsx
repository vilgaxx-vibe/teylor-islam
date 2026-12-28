import { ArrowLeft } from 'lucide-react';
import { StepProgress } from '../components/StepProgress';
import { CourseGroup } from '../types';
import { formatAgeRu, formatSeatsRu, formatSom } from '../utils/format';

interface CourseSelectionPageProps {
  groups: CourseGroup[];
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
  studentAge,
  studentName,
  isRepeatEnrollment = false,
  selectedGroupId,
  onSelectGroup,
  onBack,
  onContinue,
}: CourseSelectionPageProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroupId) return;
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

      {/* Course Options */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
        <fieldset className="flex flex-col gap-gutter-md">
          <legend className="font-body text-body-md text-light-on-surface-variant mb-2">
            Подобраны группы для возраста {formatAgeRu(studentAge)}
          </legend>

          {groups.map((group) => {
            const freeSeats = Math.max(0, group.capacity - group.enrolled);
            const isSelected = group.id === selectedGroupId;
            const isFull = freeSeats <= 0;

            return (
              <label
                key={group.id}
                className={`flex items-start gap-gutter-md rounded-lg p-gutter-lg transition-colors ${
                  isFull
                    ? 'border border-light-outline-variant bg-light-surface-container/60 opacity-60 cursor-not-allowed'
                    : isSelected
                      ? 'border-2 border-light-primary bg-light-surface-container-low cursor-pointer'
                      : 'border border-light-outline-variant bg-light-surface hover:border-light-primary cursor-pointer'
                }`}
              >
                <input
                  type="radio"
                  name="course"
                  value={group.id}
                  checked={isSelected}
                  disabled={isFull}
                  onChange={() => onSelectGroup(group.id)}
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
                      {formatSom(group.price)} / мес
                    </span>
                    <span
                      className={`font-body text-label-md tabular-nums ${
                        isFull ? 'text-light-error' : 'text-light-primary'
                      }`}
                    >
                      {isFull ? 'Мест нет' : formatSeatsRu(freeSeats)}
                    </span>
                  </div>
                </div>
              </label>
            );
          })}
        </fieldset>

        {/* Main Button */}
        <button
          type="submit"
          className="w-full inline-flex items-center justify-center rounded-md bg-light-secondary-container text-light-on-secondary-container px-gutter-xl py-4 font-body text-label-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
        >
          Перейти к оплате
        </button>
      </form>
    </main>
  );
}
