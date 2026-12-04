import type { MonthlyState } from "./monthly-model";
import { monthlyScore } from "./monthly-model";
import type { Member } from "./model";
export type WallFilters = {
  query: string;
  sector: string;
  contract: string;
  status: string;
  kind: string;
  minimum: string;
  maximum: string;
  sort: string;
};
export function filterWall(
  people: Member[],
  state: MonthlyState,
  month: string,
  f: WallFilters,
) {
  const score = (id: string, kind: string) => {
    const e = state.evaluations.find(
      (e) =>
        e.person === id &&
        e.cycle.start.startsWith(month) &&
        e.template.kind === kind,
    );
    return e ? monthlyScore(e) : null;
  };
  const sortKind = f.sort.startsWith("behavior")
    ? "Comportamental"
    : "Operacional";
  const rows = people.filter((p) => {
    if (
      f.query &&
      !p.name
        .toLocaleLowerCase("pt-BR")
        .includes(f.query.toLocaleLowerCase("pt-BR"))
    )
      return false;
    if (
      (f.sector && p.sector !== f.sector) ||
      (f.contract && p.contract !== f.contract)
    )
      return false;
    const evaluations = state.evaluations.filter(
      (e) =>
        e.person === p.id &&
        e.cycle.start.startsWith(month) &&
        (!f.kind || e.template.kind === f.kind),
    );
    if (f.kind && !evaluations.length) return false;
    if (f.status === "Sem avaliação" && evaluations.length) return false;
    if (
      f.status &&
      f.status !== "Sem avaliação" &&
      !evaluations.some((e) =>
        f.status === "Pendente"
          ? e.status !== "Publicada"
          : e.status === f.status,
      )
    )
      return false;
    const n = score(p.id, f.kind || sortKind);
    if (f.minimum !== "" && (n === null || n < Number(f.minimum))) return false;
    if (f.maximum !== "" && (n === null || n > Number(f.maximum))) return false;
    return true;
  });
  return rows.sort((a, b) => {
    if (f.sort === "alpha") return a.name.localeCompare(b.name, "pt-BR");
    const x = score(a.id, sortKind),
      y = score(b.id, sortKind);
    if (x === null && y === null) return a.name.localeCompare(b.name, "pt-BR");
    if (x === null) return 1;
    if (y === null) return -1;
    return (
      (f.sort.endsWith("desc") ? y - x : x - y) ||
      a.name.localeCompare(b.name, "pt-BR")
    );
  });
}
