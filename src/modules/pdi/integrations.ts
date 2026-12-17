import type { NotificationItem } from "../notifications/model";
import { admin, type Scope } from "../career/model";
import { pdiProjection, type PdiState } from "./model";
import { activePlan, endOf, monthlyPending } from "./planning";
/** Authorized local feed contract. No remote notification or database writes. */
export function pdiNotificationFeed(
  state: PdiState,
  scope: Scope,
): NotificationItem[] {
  const visible = pdiProjection(state, scope),
    items: NotificationItem[] = [];
  for (const p of visible.plans) {
    const person = visible.people.find((x) => x.id === p.person);
    const add = (kind: string, title: string, message: string) =>
      items.push({
        id: `pdi:${p.id}:${kind}`,
        kind: "Atividades",
        title,
        message,
        createdAt: p.history.at(-1)?.at ?? new Date().toISOString(),
        destination: "pdi",
      });
    if (scope.rh && p.status === "Em aprovação")
      add("approval", "PDI aguardando aprovação", person?.name ?? "");
    if (scope.leader && p.leader === scope.user && monthlyPending(p))
      add("checkin", "Acompanhamento de PDI pendente", person?.name ?? "");
    if (
      activePlan(p) &&
      endOf(p) <=
        new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
    )
      add("expiry", "PDI próximo do vencimento", person?.name ?? "");
    if (!admin(scope) && person?.user === scope.user && activePlan(p))
      add("active", "Seu PDI está disponível", p.published?.objective ?? "");
  }
  return items;
}
