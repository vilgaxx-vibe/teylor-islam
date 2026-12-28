import { Application, CourseGroup } from '../types';

export function isGroupFull(group: CourseGroup): boolean {
  return group.enrolled >= group.capacity;
}

export function isAgeSuitable(group: CourseGroup, age: number): boolean {
  return age >= group.minAge && age <= group.maxAge;
}

/** У ученика уже есть незакрытая заявка в эту группу. */
export function hasOpenApplication(
  applications: Application[],
  inn: string,
  groupId: string
): boolean {
  return applications.some(
    (a) =>
      a.inn === inn &&
      a.groupId === groupId &&
      !a.coursePassed &&
      a.enrollmentStatus !== 'rejected'
  );
}
