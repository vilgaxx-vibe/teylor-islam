import { useState } from 'react';
import {
  BadgeCheck,
  Clock,
  FileEdit,
  GraduationCap,
  Landmark,
  MapPin,
  Phone,
} from 'lucide-react';
import { CourseGroup } from '../types';
import { formatSeatsRu, formatSom, HERO_CLASSROOM_URL } from '../utils/format';

interface HomePageProps {
  groups: CourseGroup[];
  onStartEnrollment: (preselectedGroupId?: string) => void;
  onOpenCabinet: () => void;
}

export function HomePage({ groups, onStartEnrollment, onOpenCabinet }: HomePageProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  return (
    <div className="flex-1 flex flex-col bg-light-background text-light-on-background">
      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-5xl mx-auto px-page-margin py-gutter-xl md:py-section">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl items-stretch">
            <div className="md:col-span-7 flex flex-col justify-center items-start gap-gutter-lg">
              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-primary text-balance">
                Запись на курсы английского онлайн
              </h1>

              <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
                Заполните данные один раз. На следующий курс запись займёт минуту.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => onStartEnrollment()}
                  className="inline-flex items-center justify-center rounded-md bg-light-secondary-container text-light-on-secondary-container px-gutter-xl py-4 font-body text-label-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 whitespace-nowrap"
                >
                  Записаться на курс
                </button>
                <button
                  type="button"
                  onClick={onOpenCabinet}
                  className="inline-flex items-center justify-center rounded-md border border-light-primary bg-light-surface text-light-primary px-gutter-lg py-4 font-body text-label-lg transition-colors hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 whitespace-nowrap"
                >
                  Кабинет ученика
                </button>
              </div>
            </div>

            {/* Classroom Photo with graceful fallback */}
            <div className="md:col-span-5 flex">
              <div className="relative w-full min-h-[240px] md:min-h-[300px] rounded-xl bg-light-surface-container border border-light-outline-variant overflow-hidden flex flex-col items-center justify-center">
                {!heroImgError ? (
                  <>
                    <img
                      src={HERO_CLASSROOM_URL}
                      alt="Занятия в небольшой группе английского языка в Taylor Institute"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgError(true)}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-light-on-background/80 via-light-on-background/35 to-transparent px-gutter-md py-gutter-md flex items-end">
                      <span className="font-body text-label-md text-white">
                        Занятия в небольших группах
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-gutter-sm p-gutter-lg text-center">
                    <GraduationCap className="w-10 h-10 text-light-primary" aria-hidden="true" />
                    <span className="font-body text-label-md text-light-on-surface-variant">
                      Занятия в небольших группах
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Three Steps */}
        <section
          id="steps"
          className="bg-light-surface-container-low border-y border-light-outline-variant"
        >
          <div className="max-w-5xl mx-auto px-page-margin py-gutter-xl md:py-section flex flex-col gap-gutter-lg">
            <h2 className="font-headline text-headline-lg text-light-primary">Как записаться</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              <article className="h-full rounded-lg bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
                <div className="w-11 h-11 rounded-md bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                  <FileEdit className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-title text-title-lg text-light-on-surface">
                    1. Заполните данные
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    Укажите ИНН ученика и контакты родителя один раз.
                  </p>
                </div>
              </article>

              <article className="h-full rounded-lg bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
                <div className="w-11 h-11 rounded-md bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                  <Landmark className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-title text-title-lg text-light-on-surface">
                    2. Оплатите через банк
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    Укажите ИНН ученика в назначении платежа, чтобы школа быстро нашла оплату.
                  </p>
                </div>
              </article>

              <article className="h-full rounded-lg bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
                <div className="w-11 h-11 rounded-md bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
                  <BadgeCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-title text-title-lg text-light-on-surface">
                    3. Получите подтверждение
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    Администратор проверит оплату и возраст, затем подтвердит запись в кабинете.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Course Cards */}
        <section
          id="courses"
          className="max-w-5xl mx-auto px-page-margin py-gutter-xl md:py-section flex flex-col gap-gutter-lg"
        >
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-lg text-light-primary">Ближайшие курсы</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Выберите подходящий уровень и расписание для занятий.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {groups.map((group) => {
              const freeSeats = Math.max(0, group.capacity - group.enrolled);
              return (
                <article
                  key={group.id}
                  onClick={() => onStartEnrollment(group.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onStartEnrollment(group.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className="h-full flex flex-col justify-between gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-lg hover:border-light-primary transition-colors cursor-pointer"
                >
                  <div className="flex flex-col gap-gutter-md">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-body text-label-md text-light-primary">
                        Уровень {group.level}
                      </span>
                      <span className="font-body text-label-sm text-light-on-surface-variant tabular-nums">
                        {group.minAge}–{group.maxAge} лет
                      </span>
                    </div>
                    <header className="flex flex-col gap-1">
                      <h3 className="font-title text-title-lg text-light-primary">{group.name}</h3>
                      <p className="font-body text-body-md text-light-on-surface-variant flex items-center gap-2">
                        <Clock className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                        <span>
                          {group.days}, {group.startTime} – {group.endTime}
                        </span>
                      </p>
                    </header>
                  </div>
                  <div className="flex items-center justify-between pt-gutter-md border-t border-light-outline-variant">
                    <span className="font-title text-title-md text-light-on-surface tabular-nums">
                      {formatSom(group.price)} / мес
                    </span>
                    <span
                      className={`font-body text-label-md tabular-nums ${
                        freeSeats > 0 ? 'text-light-primary' : 'text-light-error'
                      }`}
                    >
                      {freeSeats > 0 ? formatSeatsRu(freeSeats) : 'Мест нет'}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="contacts" className="border-t border-light-outline-variant bg-light-surface-container-low">
        <div className="max-w-5xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-md md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-1">
            <span className="font-title text-title-md text-light-primary">Taylor Institute</span>
            <span className="font-body text-body-md text-light-on-surface-variant flex items-center gap-2">
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>г. Бишкек, ул. Токтогула, 125 (демо-адрес)</span>
            </span>
          </div>

          <div className="flex flex-col gap-1 md:items-end">
            <span className="font-body text-body-md text-light-on-surface flex items-center gap-2 tabular-nums">
              <Phone className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
              <span>+996 555 012 345</span>
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Пн–Сб, 09:00 – 19:00
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
