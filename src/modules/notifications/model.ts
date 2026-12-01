import type { Shortcut } from "../home/model";
export type NotificationKind = "Comunicados" | "Atividades";
/** Future integrations provide only already-authorized display data; destinations remain catalog IDs. */
export type NotificationItem = {
  id: string;
  kind: NotificationKind;
  title: string;
  message: string;
  createdAt: string;
  destination?: string;
  initiallyRead?: boolean;
};
export type ReadPreferences = { version: 1; readAt: Record<string, string> };
export function sanitizeReadPreferences(
  value: unknown,
  items: NotificationItem[],
): ReadPreferences {
  const v = value as Partial<ReadPreferences> | null;
  const entries =
    v?.version === 1 && v.readAt && typeof v.readAt === "object"
      ? Object.entries(v.readAt)
      : [];
  const ids = new Set(items.map((i) => i.id));
  return {
    version: 1,
    readAt: Object.fromEntries(
      entries.filter(
        ([id, date]) =>
          ids.has(id) &&
          typeof date === "string" &&
          Number.isFinite(Date.parse(date)),
      ),
    ),
  };
}
export function notificationIsRead(
  item: NotificationItem,
  prefs: ReadPreferences,
) {
  return Object.hasOwn(prefs.readAt, item.id) || !!item.initiallyRead;
}
export function markNotificationsRead(
  prefs: ReadPreferences,
  ids: string[],
  items: NotificationItem[],
): ReadPreferences {
  const allowed = new Set(items.map((i) => i.id));
  const next = new Map(
      Object.entries(sanitizeReadPreferences(prefs, items).readAt),
    ),
    at = new Date().toISOString();
  for (const id of ids) if (allowed.has(id) && !next.has(id)) next.set(id, at);
  return { version: 1, readAt: Object.fromEntries(next) };
}
export function demoNotifications(
  destinations: Shortcut[],
  now = new Date(),
): NotificationItem[] {
  const has = (id: string) => destinations.some((d) => d.id === id),
    at = (h: number) => new Date(now.getTime() - h * 3600000).toISOString();
  const rows: NotificationItem[] = [
    {
      id: "demo-notice-welcome-v1",
      kind: "Comunicados",
      title: "Sua central de notificações",
      message:
        "Comunicados e atividades ficam reunidos aqui. Este é um exemplo demonstrativo, sem envio de mensagens reais.",
      createdAt: at(1),
    },
    {
      id: "demo-notice-culture-v1",
      kind: "Comunicados",
      title: "Conheça os conteúdos institucionais",
      message:
        "Explore a apresentação da YouCon e os conteúdos disponíveis para sua visualização.",
      destination: "culture",
      createdAt: at(6),
      initiallyRead: true,
    },
  ];
  const activities: [string, string, string, number][] = [
    [
      "home-office",
      "Consulte sua escala de Home Office",
      "Veja os dias e combinados demonstrativos disponíveis para seu perfil.",
      2,
    ],
    [
      "academy",
      "Um próximo passo de aprendizagem",
      "Explore os conteúdos de aprendizagem da YouCon Academy.",
      4,
    ],
    [
      "pdi",
      "Acompanhe seu desenvolvimento",
      "Consulte a experiência demonstrativa dos planos de desenvolvimento.",
      24,
    ],
    [
      "leader-goals",
      "Metas e prioridades da liderança",
      "Acesse as metas configuradas para esta visualização.",
      25,
    ],
    [
      "surveys",
      "Prepare seu próximo questionário",
      "Explore os modelos e pesquisas internas demonstrativas.",
      26,
    ],
    [
      "selection",
      "Acompanhe o processo seletivo",
      "Consulte o quadro demonstrativo no seu escopo de visualização.",
      27,
    ],
  ];
  for (const [destination, title, message, h] of activities)
    if (has(destination))
      rows.push({
        id: "demo-activity-" + destination + "-v1",
        kind: "Atividades",
        title,
        message,
        destination,
        createdAt: at(h),
        initiallyRead: h > 24,
      });
  return rows
    .filter((r) => !r.destination || has(r.destination))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
