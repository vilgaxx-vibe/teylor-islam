import * as XLSX from 'xlsx';
import {
  Application,
  BankPaymentRecord,
  MatchSummary,
  UnknownPayment,
} from '../types';
import { extractInn14, formatSom } from './format';

function normalizeKey(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function parseAmount(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.round(value);
  const cleaned = String(value ?? '')
    .replace(/\s/g, '')
    .replace(/,/g, '.')
    .replace(/[^\d.]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? Math.round(parsed) : 0;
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
  const workbook = XLSX.read(buffer, { type: 'array' });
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

export interface MatchPaymentsResult {
  applications: Application[];
  unknownPayments: UnknownPayment[];
  summary: MatchSummary;
}

/**
 * Matches bank statement payments against applications strictly by 14-digit INN
 * extracted from "Назначение платежа".
 * NEVER confirms a student automatically — admin must still verify age and click "Подтвердить".
 */
export function matchPaymentsToApplications(
  payments: BankPaymentRecord[],
  existingApplications: Application[],
  fileName: string
): MatchPaymentsResult {
  const byInn = new Map<string, BankPaymentRecord[]>();
  const unknownPayments: UnknownPayment[] = [];

  for (const payment of payments) {
    const inn = payment.extractedInn;
    if (!inn) {
      unknownPayments.push({
        id: payment.id,
        date: payment.date,
        amount: payment.amount,
        purpose: payment.purpose,
        extractedInn: null,
        reason: 'В назначении платежа не найден 14-значный ИНН',
      });
      continue;
    }

    const exists = existingApplications.some((app) => app.inn === inn);
    if (!exists) {
      unknownPayments.push({
        id: payment.id,
        date: payment.date,
        amount: payment.amount,
        purpose: payment.purpose,
        extractedInn: inn,
        reason: 'ИНН не найден среди заявок учеников',
      });
      continue;
    }

    const list = byInn.get(inn) ?? [];
    list.push(payment);
    byInn.set(inn, list);
  }

  let matchedExact = 0;
  let matchedReview = 0;

  // For students with multiple applications, apply the payment to the newest non-passed one (or newest)
  const targetAppIds = new Set<string>();
  for (const [inn] of byInn) {
    const matches = existingApplications.filter((a) => a.inn === inn);
    const active = matches.find((a) => !a.coursePassed) ?? matches[0];
    if (active) targetAppIds.add(active.id);
  }

  const nextApplications = existingApplications.map((app) => {
    if (!targetAppIds.has(app.id)) return app;
    const matched = byInn.get(app.inn);
    if (!matched || matched.length === 0) return app;

    const totalAmount = matched.reduce((sum, item) => sum + item.amount, 0);

    if (matched.length > 1) {
      matchedReview += 1;
      return {
        ...app,
        amountPaid: totalAmount,
        paymentCount: matched.length,
        paymentStatus: 'pending' as const,
        paymentReason: `Оплата поступила дважды (${matched.length} платежа на сумму ${formatSom(totalAmount)})`,
      };
    }

    const single = matched[0];
    if (single.amount === app.amountDue) {
      matchedExact += 1;
      return {
        ...app,
        amountPaid: single.amount,
        paymentCount: 1,
        paymentStatus: 'paid' as const,
        paymentReason: null,
        // Never confirm automatically: preserve current enrollmentStatus unless rejected
        enrollmentStatus:
          app.enrollmentStatus === 'rejected' ? ('pending' as const) : app.enrollmentStatus,
      };
    }

    matchedReview += 1;
    return {
      ...app,
      amountPaid: single.amount,
      paymentCount: 1,
      paymentStatus: 'pending' as const,
      paymentReason: `Сумма отличается: ${formatSom(single.amount)} вместо ${formatSom(app.amountDue)}`,
    };
  });

  return {
    applications: nextApplications,
    unknownPayments,
    summary: {
      fileName,
      totalRows: payments.length,
      matchedExact,
      matchedReview,
      unknownCount: unknownPayments.length,
      processedAt: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
    },
  };
}

export function downloadSampleExcelTemplate(): void {
  const rows = [
    {
      Дата: '28.12.2026',
      Сумма: 4800,
      'Назначение платежа': 'Оплата за курс A2, ИНН 21405201200481 Асанов Айбек',
    },
    {
      Дата: '28.12.2026',
      Сумма: 4500,
      'Назначение платежа': 'За обучение английскому, ИНН 20411201306392',
    },
    {
      Дата: '28.12.2026',
      Сумма: 4500,
      'Назначение платежа': 'Повторный перевод за курс A1, ИНН 20411201306392',
    },
    {
      Дата: '28.12.2026',
      Сумма: 5000,
      'Назначение платежа': 'Курс английского B1, ИНН 22103201008814 Токтосунов Д.',
    },
    {
      Дата: '28.12.2026',
      Сумма: 4800,
      'Назначение платежа': 'Перевод за занятия от родителя без указания ИНН',
    },
  ];
  const sheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Выписка');
  XLSX.writeFile(workbook, 'primer_vypiski_taylor.xlsx');
}
