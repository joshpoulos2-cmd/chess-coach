/** A chapter of the course; the header of course.mjs says what the fields mean. */
export interface PlanChapter { title?: string; say?: string; units?: string[]; section?: string; opening?: boolean; plans?: 'yours' | 'other' }
/** `to` is the rating the part leads up to: it then ends with that step's test and game. */
export interface PlanPart { title: string; to?: number; goal?: string; chapters: PlanChapter[] }
declare const course: PlanPart[];
export default course;
