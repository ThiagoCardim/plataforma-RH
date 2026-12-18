"use client";
import { useEffect, useState } from "react";
import { loadLocalDemo } from "../local-demo/use-local-demo";
import { admin, dateNow, type Scope } from "../career/model";
import type { NotificationItem } from "../notifications/model";
import { assignmentStatus, type V1State } from "./v1-model";
import { own, audienceAllows } from "./model";
export function useAcademyNotifications(feed?: { key: string; scope: Scope }) {
  const [items, setItems] = useState<NotificationItem[]>([]),
    serialized = JSON.stringify(feed);
  useEffect(() => {
    const feed: { key: string; scope: Scope } | undefined = serialized
      ? JSON.parse(serialized)
      : undefined;
    if (!feed) return;
    const key = feed.key.startsWith("performance-monthly-v1:")
      ? `academy-v1:${feed.key.slice("performance-monthly-v1:".length)}`
      : `academy-v1:${feed.scope.key}`;
    let alive = true;
    const refresh = async () => {
      try {
        const s = await loadLocalDemo<V1State>(key),
          next: NotificationItem[] = [];
        if (!s?.academyV1 || s.org !== feed.scope.org) {
          if (alive) setItems([]);
          return;
        }
        const p = own(s, feed.scope),
          at = dateNow() + "T12:00:00Z";
        if (p) {
          for (const a of s.assignments.filter(
            (a) => a.active && a.people.includes(p.id),
          )) {
            const status = assignmentStatus(s, a, p.id);
            if (status === "Concluído") continue;
            const title =
              a.kind === "course"
                ? s.courses.find((x) => x.id === a.target)?.published?.title
                : s.tracks.find((x) => x.id === a.target)?.name;
            next.push({
              id: `academy-required:${a.id}:${p.id}`,
              kind: "Atividades",
              title:
                status === "Atrasado"
                  ? "Treinamento com prazo vencido"
                  : "Seu próximo treinamento",
              message: `${title ?? "Academy"} · prazo ${new Date(a.due + "T12:00:00Z").toLocaleDateString("pt-BR")}`,
              createdAt: a.createdAt,
              destination: "academy",
            });
          }
          for (const r of s.externalRequests.filter(
            (r) =>
              r.person === p.id &&
              ["Aprovado", "Rejeitado", "Ajustes solicitados"].includes(
                r.status,
              ),
          ))
            next.push({
              id: `academy-external:${r.id}:${r.history.at(-1)?.at}`,
              kind: "Atividades",
              title: "Seu treinamento externo foi analisado",
              message: `${r.title} · ${r.status}`,
              createdAt: r.history.at(-1)?.at ?? at,
              destination: "academy",
            });
          for (const e of s.enrollments.filter(
            (e) => e.person === p.id && e.review,
          ))
            next.push({
              id: `academy-review:${e.id}:${e.review!.at}`,
              kind: "Atividades",
              title: "Atividade de aprendizagem analisada",
              message: `${e.snapshot.title} · ${e.state}`,
              createdAt: e.review!.at,
              destination: "academy",
            });
          for (const x of s.sessions.filter(
            (x) =>
              x.reminders &&
              audienceAllows(x.audience, p) &&
              x.schedule.date >= dateNow() &&
              x.schedule.date <=
                new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
          ))
            next.push({
              id: `academy-event:${x.id}`,
              kind: "Atividades",
              title: "Próximo encontro na Academy",
              message: `${x.title} · ${new Date(x.schedule.date + "T12:00:00Z").toLocaleDateString("pt-BR")} às ${x.schedule.time}`,
              createdAt: at,
              destination: "academy",
            });
        }
        if (admin(feed.scope)) {
          const n =
            s.courses.filter((x) => x.state === "Em aprovação").length +
            s.tracks.filter((x) => x.state === "Em aprovação").length +
            (feed.scope.rh
              ? s.externalRequests.filter((x) => x.status === "Aguardando RH")
                  .length +
                s.enrollments.filter((e) => e.state === "Aguardando RH").length
              : 0);
          if (n)
            next.push({
              id: "academy-approvals:" + n,
              kind: "Atividades",
              title: "Aprovações pendentes na Academy",
              message: `${n} registro(s) para análise.`,
              createdAt: at,
              destination: "academy",
            });
        }
        if (alive) setItems(next);
      } catch {
        if (alive) setItems([]);
      }
    };
    void refresh();
    const changed = (e: Event) => {
      if ((e as CustomEvent).detail?.key === key) void refresh();
    };
    window.addEventListener("youcon-local-demo-saved", changed);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.removeEventListener("youcon-local-demo-saved", changed);
      window.removeEventListener("focus", refresh);
    };
  }, [serialized]);
  return items;
}
