import { BookOpen, CheckCircle2, Landmark, ShieldCheck, User } from 'lucide-react';

interface StepProgressProps {
  currentStep: 1 | 2 | 3 | 4;
}

export function StepProgress({ currentStep }: StepProgressProps) {
  const steps = [
    { id: 1 as const, label: 'Данные', icon: User },
    { id: 2 as const, label: 'Возраст', icon: ShieldCheck },
    { id: 3 as const, label: 'Курс', icon: BookOpen },
    { id: 4 as const, label: 'Оплата', icon: Landmark },
  ];

  return (
    <nav aria-label="Этапы записи" className="grid grid-cols-4 gap-2 sm:gap-gutter-sm">
      {steps.map((step) => {
        const isCompleted = step.id < currentStep;
        const isActive = step.id === currentStep;
        const isReached = isCompleted || isActive;
        const Icon = isCompleted ? CheckCircle2 : step.icon;

        return (
          <div key={step.id} className="flex flex-col gap-2 min-w-0">
            <div className="h-1.5 rounded-full overflow-hidden bg-light-surface-container-high">
              {isReached && (
                <div
                  className={`h-full rounded-full bg-light-primary ${
                    isActive ? 'animate-step-fill' : ''
                  }`}
                />
              )}
            </div>
            <div
              className={`flex items-center gap-1 sm:gap-1.5 min-w-0 ${
                isReached ? 'text-light-primary' : 'text-light-on-surface-variant'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-body text-label-sm sm:text-label-md truncate">
                {step.label}
              </span>
            </div>
          </div>
        );
      })}
    </nav>
  );
}
