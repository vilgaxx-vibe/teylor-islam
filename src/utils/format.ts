export const INSTITUTE_LOGO_URL = '/src/assets/images/taylor_logo.jpg';

export const HERO_CLASSROOM_URL = '/src/assets/images/taylor_classroom_hero_1798445401814.jpg';

export const BANK_DETAILS = {
  recipient: 'ОсОО «Тейлор Институт» (демо)',
  bank: 'Береке Банк (демо)',
  account: '1091800045210984',
};

export function formatSom(amount: number): string {
  return `${amount.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} сом`;
}

export function maskInn(inn: string): string {
  const digits = inn.replace(/\D/g, '');
  if (digits.length < 5) return inn;
  return `${digits[0]}${'*'.repeat(Math.max(4, digits.length - 5))}${digits.slice(-4)}`;
}

/** Прячет все 14-значные ИНН внутри текста, например в назначении платежа. */
export function maskInnInText(text: string): string {
  return text.replace(/(?<!\d)\d{14}(?!\d)/g, (inn) => maskInn(inn));
}

export function pluralizeRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

export function formatAgeRu(age: number): string {
  return `${age} ${pluralizeRu(age, 'год', 'года', 'лет')}`;
}

export function formatSeatsRu(free: number): string {
  return `${free} ${pluralizeRu(free, 'место', 'места', 'мест')}`;
}

export function formatSeatsFreeRu(free: number): string {
  if (free <= 0) return 'Нет свободных мест';
  const word = pluralizeRu(free, 'место свободно', 'места свободно', 'мест свободно');
  return `${free} ${word}`;
}

export interface InnParseResult {
  valid: boolean;
  age: number | null;
  birthDate: string | null;
  error: string | null;
}

/**
 * Validates a fictional 14-digit Kyrgyz INN/PIN: GDDMMYYYYNNNNN
 * - Exactly 14 digits
 * - First digit is 1 or 2
 * - Digits 2-9 are a real birth date DDMMYYYY
 */
export function parseKyrgyzInn(raw: string): InnParseResult {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 0) {
    return { valid: false, age: null, birthDate: null, error: 'Введите ИНН из 14 цифр.' };
  }
  if (digits.length !== 14) {
    return {
      valid: false,
      age: null,
      birthDate: null,
      error: `ИНН должен содержать ровно 14 цифр (сейчас введено ${digits.length}).`,
    };
  }

  const genderDigit = Number(digits[0]);
  if (genderDigit !== 1 && genderDigit !== 2) {
    return {
      valid: false,
      age: null,
      birthDate: null,
      error: 'Первая цифра ИНН должна быть 1 или 2.',
    };
  }

  const today = new Date();
  const day = Number(digits.slice(1, 3));
  const month = Number(digits.slice(3, 5));
  const year = Number(digits.slice(5, 9));

  if (month < 1 || month > 12) {
    return {
      valid: false,
      age: null,
      birthDate: null,
      error: 'Некорректный месяц рождения в ИНН (должен быть от 01 до 12).',
    };
  }

  if (year < 1930 || year > today.getFullYear()) {
    return {
      valid: false,
      age: null,
      birthDate: null,
      error: 'Некорректный год рождения в ИНН.',
    };
  }

  const dob = new Date(year, month - 1, day);
  if (
    day < 1 ||
    day > 31 ||
    dob.getFullYear() !== year ||
    dob.getMonth() !== month - 1 ||
    dob.getDate() !== day
  ) {
    return {
      valid: false,
      age: null,
      birthDate: null,
      error: 'Такой даты рождения не существует. Проверьте цифры 2–9 (ДДММГГГГ).',
    };
  }

  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() - (month - 1);
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }

  if (age < 4 || age > 95) {
    return {
      valid: false,
      age: null,
      birthDate: null,
      error: 'Проверьте дату рождения в ИНН (возраст должен быть от 4 до 95 лет).',
    };
  }

  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return { valid: true, age, birthDate: `${dd}.${mm}.${year}`, error: null };
}

export function extractInn14(text: string): string | null {
  const candidates = text.match(/(?<!\d)\d{14}(?!\d)/g) ?? [];
  // В назначении может стоять и другой 14-значный номер: берём тот, что похож на ИНН
  return candidates.find((value) => parseKyrgyzInn(value).valid) ?? candidates[0] ?? null;
}

export function extractFirstName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return parts[1];
  return parts[0] || 'Ученик';
}
