export type Course = 'starter' | 'main' | 'dessert';
export const COURSES: Course[] = ['starter', 'main', 'dessert'];
export const COURSE_LABEL: Record<Course, string> = {
  starter: 'Starter',
  main: 'Main',
  dessert: 'Dessert',
};

/**
 * A guest's choice for one course:
 * - null      → "Not entered" (we do not know yet)
 * - 'none'    → "No course" (guest explicitly does not want this course)
 * - string id → a dish id from the menu
 */
export type Choice = null | 'none' | string;
export const NO_COURSE = 'none';

export type AllergyStatus = 'unknown' | 'none' | 'recorded';

export interface Dish {
  id: string;
  course: Course;
  name: string;
}

export interface Guest {
  id: string;
  name: string;
  room: string;
  starter: Choice;
  main: Choice;
  dessert: Choice;
  dietary: string;
  allergyStatus: AllergyStatus;
  allergyDetails: string;
  requests: string;
  seatId: string | null;
}

export interface Table {
  id: string;
  label: string;
  group: string;
  x: number;
  y: number;
  /** degrees, multiple of 45, 0..315 */
  rotation: number;
}

export interface Seat {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface Layout {
  tables: Table[];
  seats: Seat[];
}

export interface Dinner {
  label: string;
  date: string;
  /** true only when the fictional sample data is loaded */
  isSample: boolean;
}

export interface AppData {
  dinner: Dinner;
  dishes: Dish[];
  guests: Guest[];
  layout: Layout;
}

export const STORAGE_VERSION = 1;
export const APP_ID = 'dinner-seating';

export interface StoredEnvelope {
  app: typeof APP_ID;
  version: number;
  savedAt: string;
  data: AppData;
}
