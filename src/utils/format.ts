export const INSTITUTE_LOGO_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrDtrTdAcdRbWN5vZ6_lMax1Sj4O9Nh9WVCnrh8UWkW4cqNjt5zerLGWmSRWUvFtIOkSHcEmD-9J0dR6xVEPEJrvtrGHid4_9iRaUNRQ1GGMjnQBAkLUIx3pfpFLP_SNf6icUinSoE429FmeBYRkOmG-XKO7IdQEp7lMxRSz9p1zsfkEBt1hH3vBltuks0C_vJ_ZzWc7l3bzc_IOblhhG4nPmhZQ-RX4tnu3hzvAg4HmdnUWl53yDhoPrGY';

export const HERO_CLASSROOM_URL = '/src/assets/images/taylor_classroom_hero_1798445401814.jpg';

export const BANK_DETAILS = {
  recipient: 'ОсОО «Тейлор Институт» (демо)',
  bank: 'Береке Банк (демо)',
  account: '1091800045210984',
};

const REFERENCE_DATE = new Date(2026, 11, 28);

export function formatSom(amount: number): string {
  return `${Math.round(amount).toLocaleString('ru-RU').replace(/,/g, ' ')} сом`;
}

export function maskInn(inn: string): string {
  const digits = inn.replace(/\D/g, '');
  if (digits.length < 5) return inn;
  return `${digits[0]}${'*'.repeat(Math.max(4, digits.length - 5))}${digits.slice(-4)}`;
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

  if (year < 1930 || year > REFERENCE_DATE.getFullYear()) {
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

  let age = REFERENCE_DATE.getFullYear() - year;
  const monthDiff = REFERENCE_DATE.getMonth() - (month - 1);
  if (monthDiff < 0 || (monthDiff === 0 && REFERENCE_DATE.getDate() < day)) {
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
  const match = text.match(/(?<!\d)(\d{14})(?!\d)/);
  return match ? match[1] : null;
}

export function extractFirstName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return parts[1];
  return parts[0] || 'Ученик';
}
