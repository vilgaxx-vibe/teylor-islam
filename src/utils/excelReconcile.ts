import * as XLSX from 'xlsx';
import {
  Application,
  BankPaymentRecord,
  MatchSummary,
  StoredPayment,
  UnknownPayment,
} from '../types';
import { extractInn14, formatSom, pluralizeRu } from './format';

function normalizeKey(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/** Понимает «4 800», «4 800,00», «4,800.00», «4.800,00». Списания остаются отрицательными. */
export function parseAmount(value: unknown): number {
  const round = (n: number) => (Number.isFinite(n) ? Math.round(n * 100) / 100 : 0);
  if (typeof value === 'number') return round(value);

  const text = String(value ?? '').replace(/[\s\u2212]/g, (c) => (c === '\u2212' ? '-' : ''));
  const digits = (text.match(/\d[\d.,]*/)?.[0] ?? '').replace(/[.,]+$/, '');
  // Последний разделитель дробный, если после него 1–2 цифры; остальные делят тысячи
  const fraction = digits.match(/[.,](\d{1,2})$/);
  const whole = (fraction ? digits.slice(0, -fraction[0].length) : digits).replace(/[.,]/g, '');
  const parsed = Number(`${whole}.${fraction ? fraction[1] : '0'}`);
  return round(/^[^\d]*-/.test(text) ? -parsed : parsed);
}

function formatExcelDate(value: unknown): string {
  if (typeof value === 'number' && value > 20000 && value < 80000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      const dd = String(parsed.d).padStart(2, '0');
      const mm = String(parsed.m).padStart(2, '0');
      return `${dd}.${mm}.${parsed.y}`;
    }
  }
  const str = String(value ?? '').trim();
  return str || '—';
}

function pickColumn(row: Record<string, unknown>, candidates: string[]): unknown {
  const keys = Object.keys(row);
  for (const key of keys) {
    const k = normalizeKey(key);
    if (candidates.some((c) => k.includes(c))) {
      return row[key];
    }
  }
  return '';
}

export async function readBankStatementXlsx(file: File): Promise<BankPaymentRecord[]> {
  const buffer = await file.arrayBuffer();
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'array' });
  } catch {
    throw new Error('Не удалось прочитать файл. Загрузите выписку в формате .xlsx.');
  }
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('В файле нет листов с данными.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  if (rawRows.length === 0) {
    throw new Error('Файл пустой. Нужны столбцы: Дата, Сумма, Назначение платежа.');
  }

  const records: BankPaymentRecord[] = [];
  rawRows.forEach((raw, index) => {
    const dateVal = pickColumn(raw, ['дата', 'date']);
    const amountVal = pickColumn(raw, ['сумм', 'amount', 'sum']);
    const purposeVal = pickColumn(raw, ['назнач', 'описан', 'коммент', 'purpose', 'description']);

    const purpose = String(purposeVal ?? '').trim();
    const amount = parseAmount(amountVal);
    if (!purpose && !amount) return;

    records.push({
      id: `pay-${Date.now()}-${index}`,
      date: formatExcelDate(dateVal),
      amount,
      purpose: purpose || 'Без назначения платежа',
      extractedInn: extractInn14(purpose),
    });
  });

  if (records.length === 0) {
    throw new Error(
      'Не удалось прочитать платежи. Проверьте, что в таблице есть столбцы «Дата», «Сумма», «Назначение платежа».'
    );
  }

  return records;
}

/** Одинаковые дата, сумма и назначение — это одна и та же строка выписки. */
function paymentKey(payment: BankPaymentRecord): string {
  return [payment.date, payment.amount, normalizeKey(payment.purpose)].join('|');
}

/**
 * Убирает строки, которые уже есть в истории: повторная загрузка того же файла
 * или выписки за пересекающийся период. Сравнивается количество одинаковых строк,
 * поэтому двойная оплата внутри одного файла не теряется.
 */
function skipAlreadyLoaded(
  incoming: BankPaymentRecord[],
  history: StoredPayment[]
): BankPaymentRecord[] {
  const loaded = new Map<string, number>();
  for (const payment of history) {
    const key = paymentKey(payment);
    loaded.set(key, (loaded.get(key) ?? 0) + 1);
  }
  return incoming.filter((payment) => {
    const key = paymentKey(payment);
    const left = loaded.get(key) ?? 0;
    if (left === 0) return true;
    loaded.set(key, left - 1);
    return false;
  });
}

/**
 * Заявка для платежа: сначала открытая и ещё не оплаченная, затем любая открытая
 * (так видна двойная оплата), затем отклонённая. К сданному курсу платёж не относим.
 */
function findTargetApplication(
  payment: BankPaymentRecord,
  applications: Application[]
): Application | undefined {
  if (!payment.extractedInn || payment.amount <= 0) return undefined;
  const candidates = applications.filter(
    (a) => a.inn === payment.extractedInn && !a.coursePassed
  );
  const open = candidates.filter((a) => a.enrollmentStatus !== 'rejected');
  return open.find((a) => a.paymentStatus !== 'paid') ?? open[0] ?? candidates[0];
}

/** Пересчитывает оплату заявки по всей истории её платежей. */
function applyPayments(app: Application, history: StoredPayment[]): Application {
  const own = history.filter((p) => p.applicationId === app.id);
  if (own.length === 0) return app;

  const total = Math.round(own.reduce((sum, p) => sum + p.amount, 0) * 100) / 100;
  const base = { ...app, amountPaid: total, paymentCount: own.length };

  if (total === app.amountDue) {
    return {
      ...base,
      paymentStatus: 'paid',
      paymentReason: null,
      // Оплата не подтверждает ученика: отклонённая заявка лишь возвращается на решение
      enrollmentStatus: app.enrollmentStatus === 'rejected' ? 'pending' : app.enrollmentStatus,
    };
  }

  const countLabel = `${own.length} ${pluralizeRu(own.length, 'платёж', 'платежа', 'платежей')}`;
  const isRepeated = own.length > 1 && total > app.amountDue;
  return {
    ...base,
    paymentStatus: 'pending',
    paymentReason: isRepeated
      ? `Оплата поступила повторно: ${countLabel} на ${formatSom(total)} вместо ${formatSom(app.amountDue)}`
      : `Сумма отличается: ${formatSom(total)} вместо ${formatSom(app.amountDue)}`,
  };
}

interface AssignResult {
  applications: Application[];
  payments: StoredPayment[];
  touchedIds: Set<string>;
}

/**
 * Относит платежи без заявки к ученикам строго по ИНН из «Назначения платежа».
 * НИКОГДА не подтверждает ученика: последнее слово за администратором.
 */
export function assignPayments(
  payments: StoredPayment[],
  applications: Application[]
): AssignResult {
  let nextApplications = applications;
  const nextPayments = [...payments];
  const touchedIds = new Set<string>();

  nextPayments.forEach((payment, index) => {
    if (payment.applicationId) return;
    const target = findTargetApplication(payment, nextApplications);
    if (!target) return;
    nextPayments[index] = { ...payment, applicationId: target.id };
    touchedIds.add(target.id);
    nextApplications = nextApplications.map((a) =>
      a.id === target.id ? applyPayments(a, nextPayments) : a
    );
  });

  return { applications: nextApplications, payments: nextPayments, touchedIds };
}

export function getUnknownPayments(
  payments: StoredPayment[],
  applications: Application[]
): UnknownPayment[] {
  return payments
    .filter((p) => !p.applicationId)
    .map((p) => ({
      ...p,
      reason:
        p.amount <= 0
          ? 'Сумма не распознана или это списание'
          : !p.extractedInn
            ? 'В назначении платежа не найден 14-значный ИНН'
            : applications.some((a) => a.inn === p.extractedInn)
              ? 'У ученика нет открытой заявки: курс уже сдан'
              : 'ИНН не найден среди заявок учеников',
    }));
}

export interface MatchPaymentsResult {
  applications: Application[];
  payments: StoredPayment[];
  summary: MatchSummary;
}

/** Добавляет выписку к истории платежей и сверяет её с заявками. */
export function matchPaymentsToApplications(
  incoming: BankPaymentRecord[],
  history: StoredPayment[],
  existingApplications: Application[],
  fileName: string
): MatchPaymentsResult {
  const fresh = skipAlreadyLoaded(incoming, history).map((p) => ({ ...p, applicationId: null }));
  const { applications, payments, touchedIds } = assignPayments(
    [...history, ...fresh],
    existingApplications
  );

  const touched = applications.filter((a) => touchedIds.has(a.id));
  const freshIds = new Set(fresh.map((p) => p.id));

  return {
    applications,
    payments,
    summary: {
      fileName,
      totalRows: incoming.length,
      matchedExact: touched.filter((a) => a.paymentStatus === 'paid').length,
      matchedReview: touched.filter((a) => a.paymentStatus !== 'paid').length,
      unknownCount: payments.filter((p) => freshIds.has(p.id) && !p.applicationId).length,
      skippedCount: incoming.length - fresh.length,
      processedAt: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
    },
  };
}

export function downloadSampleExcelTemplate(
  payments: Array<Pick<BankPaymentRecord, 'date' | 'amount' | 'purpose'>>
): void {
  const rows = payments.map((p) => ({
    Дата: p.date,
    Сумма: p.amount,
    'Назначение платежа': p.purpose,
  }));
  const sheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Выписка');
  XLSX.writeFile(workbook, 'primer_vypiski_taylor.xlsx');
}
