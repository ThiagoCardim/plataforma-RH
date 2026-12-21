import { describe, it, expect } from "vitest";
import type { Scope } from "@/modules/career/model";
import {
  initialHub,
  projection,
  saveSubmission,
  decide,
  saveInstitution,
  blank,
  react,
  bookmark,
  comment,
  moderate,
  visiblePayload,
  moveInstitution,
  type Payload,
  type Event,
  type Value,
} from "@/modules/culture/hub-model";
const rh: Scope = {
  user: "hr",
  name: "RH fictício",
  org: "org",
  key: "test",
  rh: true,
  director: false,
  leader: false,
  contract: "CLT",
};
const initial = () => initialHub(rh);
const c = (type: Scope["contract"] = "CLT"): Scope => {
  const p = initial().people.find((p) => p.contract === type)!;
  return { ...rh, user: p.user, name: p.name, rh: false, contract: type };
};
const payload = (): Payload => ({
  title: "História de teste",
  body: "Uma experiência coletiva fictícia.",
  category: "Boas práticas",
  files: [],
  audience: { contracts: ["CLT", "Estágio", "PJ"], sectors: [] },
  onWall: true,
});
const send = (actor = c()) =>
  saveSubmission(
    initial(),
    actor,
    { id: "entry", kind: "Publicação", draft: payload() },
    "send",
  );
describe("Cultura participativa: curadoria e visibilidade", () => {
  it("keeps pending/private author drafts out of other people projections", () => {
    const s = send(),
      author = c(),
      other = c("PJ");
    expect(projection(s, author).posts.some((p) => p.id === "entry")).toBe(
      true,
    );
    expect(projection(s, other).posts.some((p) => p.id === "entry")).toBe(
      false,
    );
    expect(() =>
      decide(s, author, "entry", "Aprovado e publicado", ""),
    ).toThrow(/exclusiva/);
  });
  it("allows every contract voluntarily and guards institutional management", () => {
    for (const t of ["CLT", "Estágio", "PJ"] as const) {
      const who = c(t);
      expect(send(who).posts.at(-1)?.status).toBe("Aguardando aprovação");
      expect(() =>
        saveSubmission(
          initial(),
          who,
          { id: "entry", kind: "Publicação", draft: payload() },
          "publish",
        ),
      ).toThrow(/exclusiva/);
      expect(() =>
        saveInstitution(initial(), who, "identity", blank("identity")),
      ).toThrow(/exclusiva/);
    }
  });
  it("requires justifications, preserves decisions and prevents duplicate approval", () => {
    const s = send();
    expect(() => decide(s, rh, "entry", "Rejeitado", "")).toThrow(
      /justificativa/,
    );
    expect(() => decide(s, rh, "entry", "Ajustes solicitados", "")).toThrow(
      /justificativa/,
    );
    let next = decide(
      s,
      rh,
      "entry",
      "Ajustes solicitados",
      "Esclareça o contexto.",
    );
    next = saveSubmission(
      next,
      c(),
      {
        id: "entry",
        kind: "Publicação",
        draft: { ...payload(), body: "Contexto esclarecido." },
      },
      "send",
    );
    next = decide(next, rh, "entry", "Aprovado e publicado", "Revisado.");
    expect(next.posts.filter((p) => p.id === "entry")).toHaveLength(1);
    expect(next.posts.at(-1)?.history).toHaveLength(4);
    expect(() => decide(next, rh, "entry", "Aprovado e publicado", "")).toThrow(
      /analisado/,
    );
  });
  it("keeps a published snapshot while a new edit is reviewed without exposing the edit", () => {
    let s = decide(send(), rh, "entry", "Aprovado e publicado", "");
    s = saveSubmission(
      s,
      c(),
      {
        id: "entry",
        kind: "Publicação",
        draft: { ...payload(), body: "Edição ainda confidencial" },
      },
      "send",
    );
    const p = projection(s, c("PJ")).posts.find((p) => p.id === "entry")!;
    expect(p.draft.body).toBe(payload().body);
    expect(p.history).toEqual([]);
    s = decide(s, rh, "entry", "Aprovado e publicado", "");
    expect(visiblePayload(s, c("PJ"), s.posts.at(-1)!)?.body).toBe(
      "Edição ainda confidencial",
    );
  });
  it("does not resurrect an archived published version when author resubmits", () => {
    let s = decide(send(), rh, "entry", "Aprovado e publicado", "");
    s = decide(s, rh, "entry", "Arquivado", "");
    s = saveSubmission(
      s,
      c(),
      { id: "entry", kind: "Publicação", draft: payload() },
      "send",
    );
    expect(projection(s, c("PJ")).posts.some((p) => p.id === "entry")).toBe(
      false,
    );
  });
  it("enforces content audiences for read and interaction, even when id is known", () => {
    const s = saveSubmission(
      initial(),
      rh,
      {
        id: "only-clt",
        kind: "Publicação",
        draft: { ...payload(), audience: { contracts: ["CLT"], sectors: [] } },
      },
      "publish",
    );
    expect(() => react(s, c("PJ"), "only-clt")).toThrow(/indisponível/);
    expect(() => comment(s, c("PJ"), "only-clt", "teste")).toThrow();
    expect(projection(s, c("PJ")).posts.some((p) => p.id === "only-clt")).toBe(
      false,
    );
  });
  it("stores personal saves, reactions and moderation without exposing hidden comments", () => {
    const who = c("PJ");
    let s = decide(send(), rh, "entry", "Aprovado e publicado", "");
    s = react(s, who, "entry");
    s = bookmark(s, who, "entry");
    s = comment(s, who, "entry", "Comentário demonstrativo.");
    const id = s.comments.at(-1)!.id;
    expect(() => moderate(s, c(), id, true, "Motivo")).toThrow(/exclusiva/);
    s = moderate(s, rh, id, true, "Moderação de exemplo");
    expect(projection(s, c()).comments.some((x) => x.id === id)).toBe(false);
    expect(projection(s, c()).saved).toEqual([]);
    expect(projection(s, who).saved[0].ids).toEqual(["entry"]);
    expect(s.comments.at(-1)?.history[0].reason).toBe("Moderação de exemplo");
  });
  it("validates recognition references and publishes independently of awards or scoring", () => {
    const who = c("PJ"),
      s = initial();
    const p = {
      ...payload(),
      value: s.values[0].id,
      recipient: s.people[1].id,
    };
    const sent = saveSubmission(
      s,
      who,
      { id: "recognition", kind: "Reconhecimento", draft: p },
      "send",
    );
    const published = decide(
      sent,
      rh,
      "recognition",
      "Aprovado e publicado",
      "",
    );
    expect(published.posts.at(-1)?.published?.recipient).toBe(s.people[1].id);
    expect("points" in published).toBe(false);
    expect(() =>
      saveSubmission(
        s,
        who,
        {
          id: "bad",
          kind: "Reconhecimento",
          draft: { ...p, recipient: "missing" },
        },
        "send",
      ),
    ).toThrow(/Base Central/);
  });
  it("updates a single shared value for essence/practice and preserves institutional versions", () => {
    const s = initial(),
      v = {
        ...s.values[0],
        title: "Valor editado",
        positive: ["Exemplo atualizado"],
      };
    const next = saveInstitution(s, rh, "values", v);
    expect(next.values.filter((x) => x.id === v.id)).toHaveLength(1);
    expect(next.values[0].positive).toEqual(["Exemplo atualizado"]);
    expect(s.values[0].title).not.toBe("Valor editado");
    expect(next.institutionHistory.at(-1)?.item).toEqual(s.values[0]);
    expect(moveInstitution(next, rh, "values", v.id, 1).values[1].id).toBe(
      v.id,
    );
  });
  it("preserves an informational event model without presence or financial controls", () => {
    const v = {
      ...blank("events"),
      title: "Evento fictício",
      body: "Descrição",
      date: "2026-12-20",
      time: "16:00",
      location: "Sala de encontros",
      category: "Integração",
      extra: "",
    } as Event;
    const s = saveInstitution(initial(), rh, "events", v);
    expect(s.events.at(-1)).toEqual(v);
    expect("attendees" in v).toBe(false);
    expect("cost" in v).toBe(false);
    expect(() =>
      saveInstitution(s, rh, "events", {
        ...v,
        location: "https://user:password@example.invalid",
      }),
    ).toThrow(/credenciais/);
  });
  it("rejects cross-organization operations and unauthorized value references", () => {
    const s = initial();
    expect(() => projection(s, { ...c(), org: "another" })).toThrow(
      /Organização/,
    );
    const privateValue = {
      ...s.values[0],
      audience: { contracts: ["CLT"] as "CLT"[], sectors: [] },
    } as Value;
    const next = saveInstitution(s, rh, "values", privateValue);
    expect(() =>
      saveSubmission(
        next,
        c("PJ"),
        {
          id: "private",
          kind: "Experiência",
          draft: { ...payload(), value: privateValue.id },
        },
        "send",
      ),
    ).toThrow(/indisponível/);
  });
});
