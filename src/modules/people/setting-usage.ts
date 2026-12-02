import type { PersonRecord, Settings, Setting, Registry } from "./registry";
/** Only actual references block deletion; configuration history alone is not a link to a person. */
export function settingUsage(
  key: keyof Settings,
  item: Setting,
  settings: Settings,
  people: PersonRecord[],
  history: Registry["settingsHistory"],
): string {
  const names = new Set([
    item.name,
    ...history.flatMap((h) =>
      (h.settings[key] ?? [])
        .filter((i) => i.id === item.id)
        .map((i) => i.name),
    ),
  ]);
  if (key === "categories") {
    if (item.id === "invoices")
      return "Esta categoria é utilizada pelo controle de notas fiscais.";
    if (settings.documents.some((t) => t.categoryId === item.id))
      return "Esta categoria possui tipos de documentos associados.";
    if (people.some((p) => p.documents.some((d) => d.categoryId === item.id)))
      return "Esta categoria está vinculada a documentos de colaboradores, incluindo registros arquivados.";
  }
  if (
    key === "documents" &&
    people.some((p) =>
      p.documents.some(
        (d) =>
          d.requirementId === item.id ||
          (!d.requirementId &&
            names.has(d.name) &&
            d.categoryId === item.categoryId),
      ),
    )
  )
    return "Este tipo está vinculado a documentos ou solicitações de colaboradores, incluindo registros arquivados.";
  if (
    key === "fields" &&
    people.some(
      (p) =>
        Object.hasOwn(p.custom, item.id) ||
        p.snapshots.some((s) => Object.hasOwn(s.custom, item.id)),
    )
  )
    return "Este campo está vinculado a dados cadastrais ou históricos de colaboradores.";
  const field =
    key === "sectors"
      ? "department"
      : key === "positions"
        ? "position"
        : key === "units"
          ? "unit"
          : null;
  if (
    field &&
    people.some((p) =>
      [...p.engagements, ...p.snapshots.flatMap((s) => s.contracts)].some((e) =>
        names.has(e[field]),
      ),
    )
  )
    return "Este item está vinculado a cadastros ou históricos de colaboradores.";
  return "";
}
