/** A chapter of the course; the header of course.mjs says what the fields mean. */
export interface PlanChapter { title?: string; say?: string; units?: string[]; section?: string; opening?: boolean; plans?: 'yours' | 'other' }
export interface PlanPart { title: string; chapters: PlanChapter[] }
declare const course: PlanPart[];
export default course;
