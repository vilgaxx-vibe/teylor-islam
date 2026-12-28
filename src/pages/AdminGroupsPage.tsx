import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Clock, Plus, X } from 'lucide-react';
import { CourseGroup } from '../types';
import { formatSeatsFreeRu } from '../utils/format';

interface AdminGroupsPageProps {
  groups: CourseGroup[];
  onSaveGroup: (group: CourseGroup) => void;
  onAddGroup: (group: Omit<CourseGroup, 'id'>) => string;
  onBackToApplications: () => void;
}

export function AdminGroupsPage({
  groups,
  onSaveGroup,
  onAddGroup,
  onBackToApplications,
}: AdminGroupsPageProps) {
  const [selectedId, setSelectedId] = useState<string>(groups[1]?.id ?? groups[0]?.id ?? '');
  const selectedGroup = groups.find((g) => g.id === selectedId) ?? groups[0];

  const [days, setDays] = useState(selectedGroup?.days ?? '');
  const [startTime, setStartTime] = useState(selectedGroup?.startTime ?? '');
  const [endTime, setEndTime] = useState(selectedGroup?.endTime ?? '');
  const [room, setRoom] = useState(selectedGroup?.room ?? '');
  const [capacity, setCapacity] = useState(String(selectedGroup?.capacity ?? 12));
  const [price, setPrice] = useState(String(selectedGroup?.price ?? 4800));
  const [minAge, setMinAge] = useState(String(selectedGroup?.minAge ?? 10));
  const [maxAge, setMaxAge] = useState(String(selectedGroup?.maxAge ?? 18));
  const [saveError, setSaveError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLevel, setNewLevel] = useState('B2');
  const [newDays, setNewDays] = useState('Вт и Чт');
  const [newStart, setNewStart] = useState('18:00');
  const [newEnd, setNewEnd] = useState('19:30');
  const [newRoom, setNewRoom] = useState('Кабинет 205');
  const [newCapacity, setNewCapacity] = useState('12');
  const [newPrice, setNewPrice] = useState('5500');
  const [newMinAge, setNewMinAge] = useState('10');
  const [newMaxAge, setNewMaxAge] = useState('18');
  const [addError, setAddError] = useState('');

  useEffect(() => {
    if (!selectedGroup) return;
    setDays(selectedGroup.days);
    setStartTime(selectedGroup.startTime);
    setEndTime(selectedGroup.endTime);
    setRoom(selectedGroup.room);
    setCapacity(String(selectedGroup.capacity));
    setPrice(String(selectedGroup.price));
    setMinAge(String(selectedGroup.minAge));
    setMaxAge(String(selectedGroup.maxAge));
  }, [selectedGroup]);

  // Отдельно от полей: иначе сохранение сразу прячет надпись «Расписание сохранено»
  useEffect(() => {
    setSavedNotice(false);
    setSaveError('');
  }, [selectedId]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup) return;
    if (Number(minAge) > Number(maxAge)) {
      setSaveError('Возраст «от» не может быть больше возраста «до».');
      return;
    }
    setSaveError('');
    const parsedCapacity = Math.max(selectedGroup.enrolled, Math.max(1, Number(capacity) || 12));
    const parsedPrice = Math.max(0, Number(price) || selectedGroup.price);

    onSaveGroup({
      ...selectedGroup,
      days: days.trim() || selectedGroup.days,
      startTime: startTime.trim() || selectedGroup.startTime,
      endTime: endTime.trim() || selectedGroup.endTime,
      room: room.trim() || selectedGroup.room,
      capacity: parsedCapacity,
      price: parsedPrice,
      minAge: Number(minAge),
      maxAge: Number(maxAge),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 2) {
      setAddError('Введите название курса.');
      return;
    }
    if (Number(newMinAge) > Number(newMaxAge)) {
      setAddError('Возраст «от» не может быть больше возраста «до».');
      return;
    }
    const createdId = onAddGroup({
      name: newName.trim(),
      level: newLevel.trim().toUpperCase() || 'A1',
      days: newDays.trim() || 'Пн и Ср',
      startTime: newStart.trim() || '15:00',
      endTime: newEnd.trim() || '16:30',
      room: newRoom.trim() || 'Кабинет 101',
      capacity: Math.max(1, Number(newCapacity) || 12),
      enrolled: 0,
      price: Math.max(0, Number(newPrice) || 4500),
      minAge: Number(newMinAge),
      maxAge: Number(newMaxAge),
    });
    setSelectedId(createdId);
    setShowAddModal(false);
    setNewName('');
    setAddError('');
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-lg">
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onBackToApplications}
            className="md:hidden self-start inline-flex items-center gap-2 text-light-primary hover:opacity-80 transition-opacity whitespace-nowrap"
          >
            <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="font-body text-label-md">К заявкам</span>
          </button>
          <h1 className="font-headline text-headline-lg text-light-primary">
            Группы и расписание
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Контроль свободных мест в группах и обновление времени занятий.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="shrink-0 inline-flex items-center justify-center gap-2 rounded-md bg-light-secondary-container text-light-on-secondary-container px-gutter-lg py-3.5 font-body text-label-lg transition-opacity hover:opacity-90 whitespace-nowrap"
        >
          <Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Добавить группу</span>
        </button>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          {groups.map((group) => {
            const freeSeats = Math.max(0, group.capacity - group.enrolled);
            const fillPct =
              group.capacity > 0
                ? Math.min(100, Math.round((group.enrolled / group.capacity) * 100))
                : 0;
            const isSelected = group.id === selectedGroup?.id;

            const badgeStyle =
              freeSeats >= 5
                ? 'bg-success-container text-on-success-container'
                : freeSeats > 0
                  ? 'bg-warning-container text-on-warning-container'
                  : 'bg-light-error-container text-light-on-error-container';

            return (
              <article
                key={group.id}
                onClick={() => setSelectedId(group.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(group.id);
                  }
                }}
                role="button"
                tabIndex={0}
                className={`rounded-lg p-gutter-lg flex flex-col gap-gutter-md cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-2 border-light-primary bg-light-surface-container-low'
                    : 'border border-light-outline-variant bg-light-surface hover:border-light-primary/60'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-gutter-md">
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-title text-title-lg text-light-primary">
                        {group.name}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-light-primary-container text-light-on-primary-container px-2.5 py-0.5 font-body text-label-sm shrink-0">
                        {group.level}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant flex items-center gap-2">
                      <Clock className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                      <span>
                        {group.days}, {group.startTime} – {group.endTime} · {group.room}
                      </span>
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 font-body text-label-md shrink-0 self-start tabular-nums whitespace-nowrap ${badgeStyle}`}
                  >
                    {formatSeatsFreeRu(freeSeats)}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      Заполнено мест
                    </span>
                    <span className="font-body text-label-md text-light-on-surface tabular-nums">
                      {group.enrolled} / {group.capacity}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-light-surface-container-high overflow-hidden">
                    <div
                      className="h-full rounded-full bg-light-primary transition-all"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {selectedGroup && (
          <aside className="lg:col-span-5 rounded-lg border border-light-outline-variant bg-light-surface p-gutter-lg flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-1 border-b border-light-outline-variant pb-gutter-md">
              <span className="font-body text-label-md text-light-on-surface-variant">
                Редактирование расписания
              </span>
              <h2 className="font-title text-title-lg text-light-primary">
                {selectedGroup.name} · {selectedGroup.level}
              </h2>
            </div>

            <form onSubmit={handleSave} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-2">
                <span className="font-body text-label-md text-light-on-surface">Дни занятий</span>
                <input
                  type="text"
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface px-4 py-3 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-2">
                  <span className="font-body text-label-md text-light-on-surface">Начало</span>
                  <input
                    type="text"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-4 py-3 font-body text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <span className="font-body text-label-md text-light-on-surface">Окончание</span>
                  <input
                    type="text"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-4 py-3 font-body text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-2">
                  <span className="font-body text-label-md text-light-on-surface">Кабинет</span>
                  <input
                    type="text"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-4 py-3 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <span className="font-body text-label-md text-light-on-surface">
                    Мест в группе
                  </span>
                  <input
                    type="number"
                    min={Math.max(1, selectedGroup.enrolled)}
                    max={40}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-4 py-3 font-body text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-2">
                  <span className="font-body text-label-md text-light-on-surface">Возраст от</span>
                  <input
                    type="number"
                    min={4}
                    max={95}
                    required
                    value={minAge}
                    onChange={(e) => setMinAge(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-4 py-3 font-body text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="font-body text-label-md text-light-on-surface">Возраст до</span>
                  <input
                    type="number"
                    min={4}
                    max={95}
                    required
                    value={maxAge}
                    onChange={(e) => setMaxAge(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-4 py-3 font-body text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-2">
                <span className="font-body text-label-md text-light-on-surface">
                  Стоимость курса (сом)
                </span>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface px-4 py-3 font-body text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
              </label>

              {saveError && (
                <p role="alert" className="font-body text-label-sm text-light-error">
                  {saveError}
                </p>
              )}

              <button
                type="submit"
                className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-md border border-light-primary bg-light-surface text-light-primary px-gutter-lg py-3 font-body text-label-lg transition-colors hover:bg-light-primary-container"
              >
                {savedNotice ? (
                  <>
                    <Check className="w-5 h-5 text-success" aria-hidden="true" />
                    <span className="text-success">Расписание сохранено</span>
                  </>
                ) : (
                  <span>Сохранить расписание</span>
                )}
              </button>
            </form>
          </aside>
        )}
      </section>

      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-background/40 px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-group-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-light-outline-variant bg-light-surface p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-4">
              <h2 id="add-group-title" className="font-headline text-headline-md text-light-primary">
                Новая группа
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Закрыть"
                className="w-9 h-9 rounded-sm inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="flex flex-col gap-3.5">
              <div className="grid grid-cols-12 gap-3">
                <label className="col-span-8 flex flex-col gap-1">
                  <span className="font-body text-label-md text-light-on-surface">
                    Название курса
                  </span>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => {
                      setNewName(e.target.value);
                      setAddError('');
                    }}
                    placeholder="Подготовка к IELTS"
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
                <label className="col-span-4 flex flex-col gap-1">
                  <span className="font-body text-label-md text-light-on-surface">Уровень</span>
                  <input
                    type="text"
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value)}
                    placeholder="B2"
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-body text-label-md text-light-on-surface">Дни занятий</span>
                <input
                  type="text"
                  value={newDays}
                  onChange={(e) => setNewDays(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-body text-label-md text-light-on-surface">Начало</span>
                  <input
                    type="text"
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-body-md tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-body text-label-md text-light-on-surface">Окончание</span>
                  <input
                    type="text"
                    value={newEnd}
                    onChange={(e) => setNewEnd(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-body-md tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-body text-label-md text-light-on-surface">Кабинет</span>
                  <input
                    type="text"
                    value={newRoom}
                    onChange={(e) => setNewRoom(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-body text-label-md text-light-on-surface">Мест</span>
                  <input
                    type="number"
                    min={1}
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-body-md tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-body text-label-md text-light-on-surface">Цена (сом)</span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-body-md tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-body text-label-md text-light-on-surface">Возраст от</span>
                  <input
                    type="number"
                    min={4}
                    max={95}
                    required
                    value={newMinAge}
                    onChange={(e) => setNewMinAge(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-body-md tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-body text-label-md text-light-on-surface">Возраст до</span>
                  <input
                    type="number"
                    min={4}
                    max={95}
                    required
                    value={newMaxAge}
                    onChange={(e) => setNewMaxAge(e.target.value)}
                    className="w-full rounded border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-body-md tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
              </div>

              {addError && (
                <p role="alert" className="font-body text-label-sm text-light-error">
                  {addError}
                </p>
              )}

              <button
                type="submit"
                className="w-full mt-2 inline-flex items-center justify-center rounded-md bg-light-secondary-container text-light-on-secondary-container px-gutter-lg py-3 font-body text-label-lg hover:opacity-90 transition-opacity"
              >
                Создать группу
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
