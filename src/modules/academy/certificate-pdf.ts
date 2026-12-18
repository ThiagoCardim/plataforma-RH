import type { LearningArtifact } from "./model";
// Minimal, local PDF writer. All user content is hex encoded, with standard WinAnsi fonts.
function hex(text: string) {
  const special: Record<string, number> = {
    "–": 150,
    "—": 151,
    "“": 147,
    "”": 148,
    "’": 146,
    "•": 149,
  };
  return [...text]
    .map((c) =>
      (special[c] ?? (c.charCodeAt(0) <= 255 ? c.charCodeAt(0) : 63))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
}
function wrap(text: string, width: number) {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if ((line + " " + word).trim().length > width && line) {
      out.push(line);
      line = word;
    } else line = (line + " " + word).trim();
  }
  if (line) out.push(line);
  return out;
}
export function certificateCode(a: LearningArtifact) {
  let h1 = 2166136261,
    h2 = 2246822519;
  for (const ch of a.person + "|" + a.id) {
    h1 = Math.imul(h1 ^ ch.charCodeAt(0), 16777619) >>> 0;
    h2 = Math.imul(h2 ^ ch.charCodeAt(0), 3266489917) >>> 0;
  }
  return (
    "YC-" +
    a.issuedAt.slice(0, 4) +
    "-" +
    h1.toString(16).padStart(8, "0").toUpperCase() +
    h2.toString(16).padStart(8, "0").toUpperCase()
  );
}
export function certificatePdf(a: LearningArtifact): Uint8Array {
  const color = /^#[0-9a-fA-F]{6}$/.test(a.template.color)
    ? a.template.color
    : "#c94409";
  const rgb = [1, 3, 5]
    .map((i) => (parseInt(color.slice(i, i + 2), 16) / 255).toFixed(3))
    .join(" ");
  const lines: string[] = [
    "0.97 0.96 0.94 rg 0 0 842 595 re f",
    "0.10 0.09 0.08 rg 20 20 802 555 re S",
    `${rgb} RG 24 24 794 547 re S`,
    "0.10 0.09 0.08 rg 24 440 794 131 re f",
  ];
  const text = (
    s: string,
    x: number,
    y: number,
    size: number,
    bold = false,
    color = "0.12 0.12 0.11",
  ) =>
    lines.push(
      `BT /${bold ? "F2" : "F1"} ${size} Tf ${color} rg ${x} ${y} Td <${hex(s)}> Tj ET`,
    );
  text(a.template.title || "YouCon Academy", 55, 521, 20, true, "1 1 1");
  text(a.template.subtitle, 55, 500, 10, false, "0.88 0.85 0.8");
  text(a.mode.toUpperCase(), 55, 476, 25, true, "1 1 1");
  text("Certificamos que", 55, 396, 13);
  wrap(a.student, 45)
    .slice(0, 2)
    .forEach((s, i) => text(s, 55, 359 - i * 28, 25, true));
  text("concluiu o curso ou trilha", 55, 292, 13);
  wrap(a.title, 83)
    .slice(0, 3)
    .forEach((s, i) => text(s, 55, 266 - i * 21, 17, true));
  text(
    `Carga horária: ${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(a.minutes / 60)} ${a.minutes === 60 ? "hora" : "horas"}`,
    55,
    183,
    13,
  );
  text(
    "Conclusão: " +
      new Date(a.issuedAt).toLocaleDateString("pt-BR", {
        timeZone: "America/Sao_Paulo",
      }),
    450,
    183,
    13,
  );
  wrap(a.template.signature, 90)
    .slice(0, 2)
    .forEach((s, i) => text(s, 55, 139 - i * 17, 12));
  wrap(a.template.footer, 115)
    .slice(0, 2)
    .forEach((s, i) => text(s, 55, 104 - i * 12, 9));
  text("Código: " + certificateCode(a), 55, 76, 10);
  text("DEMONSTRATIVO · SEM VALIDADE OFICIAL", 55, 58, 12, true, rgb);
  const stream = lines.join("\n"),
    objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const start = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1))
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}
