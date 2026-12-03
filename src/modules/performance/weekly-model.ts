import { admin, assert, type Scope } from "../career/model";
import type { MonthlyState } from "./monthly-model";
export function prepareMatrix(
  s: MonthlyState,
  c: Scope,
  person: string,
  month: string,
): MonthlyState {
  const p = s.people.find((p) => p.id === person);
  assert(
    s.org === c.org &&
      p &&
      (admin(c) || (c.leader && c.contract !== "PJ" && p.user === c.user)),
    "Acompanhamento fora do seu escopo.",
  );
  assert(/^\d{4}-(0[1-9]|1[0-2])$/.test(month), "Competência inválida.");
  return s;
}
