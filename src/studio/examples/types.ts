/** A tested drawing that shows a model how such a figure is made. It is a reference, not a form to fill in. */
export interface Example {
  id: string;
  /** What it shows, in the words a course would use. */
  title: string;
  /** Search words and course topics it belongs to. */
  topics: string;
  code: string;
}
/** One subject's examples. String.raw keeps the backslashes as they are typed. */
export const example = (id: string, title: string, topics: string, code: string): Example => ({ id, title, topics, code: code.trim() });
