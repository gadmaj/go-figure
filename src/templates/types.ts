import type { Static, TSchema } from "typebox";
export interface Template<S extends TSchema = TSchema> {
  id: string;
  title: string;
  subject: "materials" | "mechanics" | "linear-algebra" | "calculus" | "robotics" | "machine-learning" | "general";
  /** Tells the drawer when this template fits. */
  use: string;
  schema: S;
  example: Static<S>;
  /** Checks a schema cannot express. */
  check?(values: Static<S>): string[];
  draw(values: Static<S>): string;
}
export const template = <S extends TSchema>(definition: Template<S>): Template => definition as unknown as Template;
