export type RoleMode = 'student' | 'admin';

export type StudentViewId = 'home' | 'register' | 'age-verify' | 'courses' | 'payment' | 'cabinet';

export type AdminViewId = 'applications' | 'groups';

export type PaymentStatus = 'paid' | 'pending' | 'unpaid';

export type EnrollmentStatus = 'pending' | 'confirmed' | 'rejected' | 'passed';

export type AgeVerificationMethod = 'tunduk' | 'document' | 'none';

export interface CourseGroup {
  id: string;
  name: string;
  level: string;
  days: string;
  startTime: string;
  endTime: string;
  room: string;
  price: number;
  capacity: number;
  enrolled: number;
  minAge: number;
  maxAge: number;
}

export interface StudentProfile {
  inn: string;
  fullName: string;
  phone: string;
  parentPhone: string;
  parentName?: string;
  consent: boolean;
  ageVerificationMethod: AgeVerificationMethod;
}

export interface BankPaymentRecord {
  id: string;
  date: string;
  amount: number;
  purpose: string;
  extractedInn: string | null;
}

/** Платёж в истории: сохраняется после загрузки каждой выписки. */
export interface StoredPayment extends BankPaymentRecord {
  /** Заявка, к которой отнесён платёж. null — «Неизвестные платежи». */
  applicationId: string | null;
}

export interface UnknownPayment extends BankPaymentRecord {
  reason: string;
}

export interface Application {
  id: string;
  studentName: string;
  inn: string;
  age: number;
  phone: string;
  parentPhone: string;
  parentName?: string;
  groupId: string;
  courseLabel: string;
  courseLevel: string;
  scheduleLabel: string;
  amountDue: number;
  amountPaid: number;
  paymentCount: number;
  paymentStatus: PaymentStatus;
  paymentReason: string | null;
  enrollmentStatus: EnrollmentStatus;
  ageVerified: boolean;
  ageVerificationMethod: AgeVerificationMethod;
  coursePassed: boolean;
  createdAt: string;
}

export interface MatchSummary {
  fileName: string;
  totalRows: number;
  matchedExact: number;
  matchedReview: number;
  unknownCount: number;
  /** Строки, которые уже были в загруженных ранее выписках. */
  skippedCount: number;
  processedAt: string;
}

export interface DemoState {
  groups: CourseGroup[];
  applications: Application[];
  payments: StoredPayment[];
  lastMatchSummary: MatchSummary | null;
  studentProfile: StudentProfile;
  /** Пустая строка — курс ещё не выбран. */
  selectedGroupId: string;
  activeApplicationId: string | null;
}
