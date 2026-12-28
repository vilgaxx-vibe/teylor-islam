import { RotateCcw, ShieldCheck, User } from 'lucide-react';
import { RoleMode } from '../types';
import { BrandLogo } from './BrandLogo';

interface DemoChromeProps {
  role: RoleMode;
  onRoleChange: (role: RoleMode) => void;
  onHome: () => void;
  onResetDemo: () => void;
  showNavLinks?: boolean;
  onOpenCabinet?: () => void;
  onOpenGroups?: () => void;
  activeAdminTab?: 'applications' | 'groups';
  onChangeAdminTab?: (tab: 'applications' | 'groups') => void;
}

export function DemoChrome({
  role,
  onRoleChange,
  onHome,
  onResetDemo,
  showNavLinks = false,
  onOpenCabinet,
  activeAdminTab,
  onChangeAdminTab,
}: DemoChromeProps) {
  return (
    <div className="sticky top-0 z-40">
      {/* Always-visible thin demo disclaimer bar */}
      <div className="bg-light-primary text-light-on-primary px-page-margin py-1.5 text-center">
        <p className="font-body text-label-sm leading-snug">
          Демо-версия. Все данные вымышленные. Не вводите настоящий ИНН.
        </p>
      </div>

      {/* Main Header */}
      <header className="border-b border-light-outline-variant bg-light-surface">
        <div className="max-w-6xl mx-auto px-page-margin py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-gutter-md min-w-0">
            <BrandLogo size="sm" onClick={onHome} />

            {/* Optional contextual nav links on desktop */}
            {role === 'student' && showNavLinks && (
              <nav aria-label="Основная навигация" className="hidden lg:flex items-center gap-5 ml-2">
                <a
                  href="#courses"
                  className="font-body text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap"
                >
                  Курсы
                </a>
                <a
                  href="#steps"
                  className="font-body text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap"
                >
                  Как записаться
                </a>
                {onOpenCabinet && (
                  <button
                    type="button"
                    onClick={onOpenCabinet}
                    className="font-body text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap"
                  >
                    Кабинет ученика
                  </button>
                )}
              </nav>
            )}

            {role === 'admin' && onChangeAdminTab && (
              <nav aria-label="Разделы администратора" className="hidden md:flex items-center gap-1 ml-2">
                <button
                  type="button"
                  onClick={() => onChangeAdminTab('applications')}
                  className={`px-3 py-1.5 rounded-sm font-body text-label-md transition-colors whitespace-nowrap ${
                    activeAdminTab === 'applications'
                      ? 'bg-light-primary-container text-light-primary'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  Заявки и оплаты
                </button>
                <button
                  type="button"
                  onClick={() => onChangeAdminTab('groups')}
                  className={`px-3 py-1.5 rounded-sm font-body text-label-md transition-colors whitespace-nowrap ${
                    activeAdminTab === 'groups'
                      ? 'bg-light-primary-container text-light-primary'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  Группы и расписание
                </button>
              </nav>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Role switch: Ученик / Администратор */}
            <div
              role="group"
              aria-label="Переключение режима просмотра"
              className="inline-flex items-center p-1 rounded-md bg-light-surface-container border border-light-outline-variant/60"
            >
              <button
                type="button"
                aria-pressed={role === 'student'}
                onClick={() => onRoleChange('student')}
                className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 sm:px-3 py-1.5 font-body text-label-sm sm:text-label-md transition-colors whitespace-nowrap ${
                  role === 'student'
                    ? 'bg-light-surface text-light-primary border border-light-outline-variant/70'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>Ученик</span>
              </button>
              <button
                type="button"
                aria-pressed={role === 'admin'}
                onClick={() => onRoleChange('admin')}
                className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 sm:px-3 py-1.5 font-body text-label-sm sm:text-label-md transition-colors whitespace-nowrap ${
                  role === 'admin'
                    ? 'bg-light-surface text-light-primary border border-light-outline-variant/70'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>Администратор</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onResetDemo}
              title="Сбросить демо"
              className="inline-flex items-center gap-1.5 rounded-md border border-light-outline-variant bg-light-surface px-2.5 sm:px-3 py-2 font-body text-label-sm text-light-on-surface-variant hover:border-light-primary hover:text-light-primary transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Сбросить демо</span>
            </button>
          </div>
        </div>
      </header>
    </div>
  );
}
