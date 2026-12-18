import { LAMINAS } from "./laminas";
import { CATS, cat, type Anotacao, type Atleta, type Dados } from "./tipos";
import { dataBr, hoje, plural, semAcento } from "./utils";

export interface Relacao { onde: string; recorte: string; atletas: Atleta[]; dados: Dados; notas: boolean; quem: string }
const AZUL = "04225A", OURO = "F0AD33", TINTA = "0B1F4D", LINHA = "D7E0EE", ZEBRA = "F3F6FC", MUDO = "4F5F7E";
const SIT = { elenco: "Elenco", avaliacao: "Em avaliação", dispensado: "Dispensado" } as const;
const BID = { ok: "BID OK", pend: "Pendência BID" } as const;
const quando = (s: string) => new Date(s).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).replace(",", "");

/** O timbre (asa e nome) desenhado na hora, com fundo transparente. */
async function timbre() {
  const c = document.createElement("canvas"), x = c.getContext("2d")!;
  c.width = 1500; c.height = 320;
  try { await document.fonts.load('750 190px "Manrope Variable"'); } catch { /* usa a letra do sistema */ }
  x.save(); x.translate(8, 8); x.scale(3.6, 3.6); x.translate(-5, -11);
  LAMINAS.forEach(([a, b], i) => { x.fillStyle = i === 4 ? "#f5b638" : "#ffffff"; x.fill(new Path2D(a)); x.fillStyle = i === 4 ? "#d18c12" : "#a3b8dc"; x.fill(new Path2D(b)); });
  x.restore();
  x.font = '750 190px "Manrope Variable",system-ui,sans-serif'; x.textBaseline = "alphabetic";
  try { (x as unknown as { letterSpacing: string }).letterSpacing = "-9px"; } catch { /* navegador antigo */ }
  x.fillStyle = "#ffffff"; x.fillText("Retrô", 440, 236);
  const w = x.measureText("Retrô").width; x.fillStyle = "#f0ad33"; x.fillText("Base", 440 + w, 236);
  const total = Math.ceil(440 + w + x.measureText("Base").width + 12), r = document.createElement("canvas");
  r.width = total; r.height = c.height; r.getContext("2d")!.drawImage(c, 0, 0);
  return { url: r.toDataURL("image/png"), prop: total / c.height };
}

function preparar(r: Relacao) {
  const ordem = (a: Atleta) => CATS.findIndex((c) => c.id === a.categoria);
  const l = [...r.atletas].sort((a, b) => ordem(a) - ordem(b) || a.nome.localeCompare(b.nome, "pt-BR"));
  const notas = new Map<string, Anotacao[]>();
  for (const n of r.dados.anotacoes) notas.set(n.atleta, [...(notas.get(n.atleta) ?? []), n]);
  const motivo = (a: Atleta) => { const d = a.status === "dispensado" && r.dados.dispensas.find((x) => x.atleta === a.id); return d ? `${dataBr(d.data)}: ${d.motivo}` : ""; };
  const el = l.filter((a) => a.status === "elenco"), al = el.filter((a) => cat(a.categoria)!.aloja), ok = el.filter((a) => a.bid === "ok").length;
  const resumo = [plural(l.length, "atleta", "atletas"), ...(el.length ? [`${ok} com BID OK`, `${el.length - ok} com pendência`] : []), ...(al.length ? [`${al.filter((a) => a.alojado).length} alojados`] : [])].join("   |   ");
  return { l, motivo, resumo, varias: new Set(l.map((a) => a.categoria)).size > 1, sits: new Set(l.map((a) => a.status)).size > 1, aloja: al.length > 0, disp: l.some((a) => a.status === "dispensado"),
    notas: (a: Atleta) => notas.get(a.id) ?? [], todas: r.notas ? l.flatMap((a) => (notas.get(a.id) ?? []).map((n) => ({ a, n }))) : [] };
}
const alojado = (a: Atleta) => (a.status !== "elenco" || !cat(a.categoria)!.aloja ? "" : a.alojado ? "Alojado" : "Não alojado");
const arquivo = (r: Relacao, ext: string) => `RetroBase_${semAcento(`${r.onde} ${r.recorte}`).replace(", com avaliacoes e dispensas", "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}_${hoje()}.${ext}`;
/* A letra do PDF só tem caracteres latinos; emoji sai. */
const limpo = (s: string) => s.replace(/[^\u0000-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\n]/g, "").trim();

export async function gerarPdf(r: Relacao): Promise<File> {
  const [{ jsPDF }, { autoTable }, fonte, marca] = await Promise.all([import("jspdf"), import("jspdf-autotable"), import("./fonte-pdf"), timbre()]);
  const p = preparar(r), d = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
  d.addFileToVFS("m.ttf", fonte.REGULAR); d.addFont("m.ttf", "M", "normal"); d.addFileToVFS("mb.ttf", fonte.FORTE); d.addFont("mb.ttf", "M", "bold");
  d.setProperties({ title: `Relação de atletas, ${r.onde}`, author: r.quem, creator: "RetrôBase" });
  const L = d.internal.pageSize.getWidth(), A = d.internal.pageSize.getHeight(), M = 14, emissao = quando(new Date().toISOString());
  const topo = () => {
    d.setFillColor("#" + AZUL); d.rect(0, 0, L, 25, "F"); d.setFillColor("#" + OURO); d.rect(0, 25, L, 1.4, "F");
    d.addImage(marca.url, "PNG", M, 6, 13 * marca.prop, 13, "timbre", "FAST");
    d.setTextColor("#ffffff"); d.setFont("M", "bold"); d.setFontSize(13); d.text("Relação de atletas", L - M, 12, { align: "right" });
    d.setFont("M", "normal"); d.setFontSize(9); d.text("Categorias de base", L - M, 17.6, { align: "right" });
  };
  const estilo = { margin: { top: 33, left: M, right: M, bottom: 17 }, theme: "plain" as const, showHead: "everyPage" as const, willDrawPage: topo,
    styles: { font: "M", fontSize: 9, textColor: "#" + TINTA, cellPadding: { top: 2.1, bottom: 2.1, left: 2.4, right: 2.4 }, valign: "middle" as const, lineColor: "#" + LINHA, lineWidth: { bottom: 0.2 }, overflow: "linebreak" as const },
    headStyles: { fillColor: "#" + AZUL, textColor: "#ffffff", fontStyle: "bold" as const, lineWidth: 0 }, alternateRowStyles: { fillColor: "#" + ZEBRA } };
  topo();
  d.setTextColor("#" + TINTA); d.setFont("M", "bold"); d.setFontSize(18); d.text(limpo(r.onde), M, 37);
  d.setFont("M", "normal"); d.setFontSize(9.5); d.setTextColor("#" + MUDO); d.text(limpo(r.recorte), M, 42.6); d.text(p.resumo, L - M, 37, { align: "right" }); d.text(`Emitido em ${emissao} por ${limpo(r.quem)}`, L - M, 42.6, { align: "right" });
  const col: [string, (a: Atleta) => string, number?][] = [["Atleta", (a) => limpo(a.nome)], ...(p.varias ? [["Categoria", (a: Atleta) => cat(a.categoria)!.nome, 22] as [string, (a: Atleta) => string, number]] : []),
    ["Posições", (a) => limpo(a.posicoes.join(" / "))], ...(p.sits ? [["Situação", (a: Atleta) => SIT[a.status], 26] as [string, (a: Atleta) => string, number]] : []),
    ["BID", (a) => (a.status === "elenco" ? BID[a.bid ?? "pend"] : ""), 30], ...(p.aloja ? [["Alojamento", alojado, 27] as [string, (a: Atleta) => string, number]] : []), ["Entrada", (a) => dataBr(a.entrada), 24],
    ...(r.notas ? [["Anotações", (a: Atleta) => String(p.notas(a).length || ""), 22] as [string, (a: Atleta) => string, number]] : []), ...(p.disp ? [["Motivo da dispensa", (a: Atleta) => limpo(p.motivo(a)), 58] as [string, (a: Atleta) => string, number]] : [])];
  const iBid = col.findIndex((c) => c[0] === "BID");
  autoTable(d, { ...estilo, startY: 48, head: [col.map((c) => c[0])], body: p.l.map((a) => col.map((c) => c[1](a))), rowPageBreak: "avoid",
    columnStyles: Object.fromEntries(col.map((c, i) => [i, { ...(c[2] ? { cellWidth: c[2] } : {}), ...(i === 0 ? { fontStyle: "bold" as const } : {}) }])),
    didParseCell: (c) => { if (c.section === "body" && c.column.index === iBid && c.cell.raw) { c.cell.styles.textColor = c.cell.raw === BID.ok ? "#1b7f45" : "#c8281e"; c.cell.styles.fontStyle = "bold"; } } });
  if (p.todas.length) {
    let y = (d as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 13;
    if (y > A - 45) { d.addPage(); topo(); y = 37; }
    d.setTextColor("#" + TINTA); d.setFont("M", "bold"); d.setFontSize(14); d.text("Anotações", M, y);
    autoTable(d, { ...estilo, startY: y + 4, head: [["Atleta", ...(p.varias ? ["Categoria"] : []), "Data", "Por", "Anotação"]],
      body: p.todas.map(({ a, n }) => [limpo(a.nome), ...(p.varias ? [cat(a.categoria)!.nome] : []), quando(n.criado), limpo(n.por), limpo(n.texto)]),
      styles: { ...estilo.styles, valign: "top" }, columnStyles: { 0: { fontStyle: "bold", cellWidth: 48 }, ...(p.varias ? { 1: { cellWidth: 22 }, 2: { cellWidth: 31 }, 3: { cellWidth: 38 } } : { 1: { cellWidth: 31 }, 2: { cellWidth: 38 } }) } });
  }
  const n = d.getNumberOfPages();
  for (let i = 1; i <= n; i++) { d.setPage(i); d.setDrawColor("#" + LINHA); d.setLineWidth(0.2); d.line(M, A - 12, L - M, A - 12); d.setFont("M", "normal"); d.setFontSize(8); d.setTextColor("#" + MUDO); d.text("Documento interno, com dados de crianças e adolescentes. Não compartilhe fora do clube.", M, A - 7.5); d.text(`Página ${i} de ${n}`, L - M, A - 7.5, { align: "right" }); }
  return new File([d.output("blob")], arquivo(r, "pdf"), { type: "application/pdf" });
}

export async function gerarXlsx(r: Relacao): Promise<File> {
  const [{ default: Excel }, marca] = await Promise.all([import("exceljs/dist/exceljs.min.js"), timbre()]);
  const p = preparar(r), w = new Excel.Workbook(), img = w.addImage({ base64: marca.url, extension: "png" });
  w.creator = r.quem; w.created = new Date();
  const cor = (argb: string) => ({ type: "pattern" as const, pattern: "solid" as const, fgColor: { argb: "FF" + argb } });
  const dia = (s: string) => new Date(s.slice(0, 10) + "T00:00:00Z");
  type Col = { t: string; l: number; v: (x: never) => unknown; fmt?: string; meio?: boolean };
  const folha = <T,>(nome: string, titulo: string, cols: Col[], linhas: T[]) => {
    const s = w.addWorksheet(nome, { views: [{ state: "frozen", ySplit: 6, showGridLines: false }], pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: "1:6", margins: { left: 0.4, right: 0.4, top: 0.4, bottom: 0.6, header: 0.2, footer: 0.3 } }, headerFooter: { oddFooter: "&L&8Documento interno, com dados de crianças e adolescentes&R&8Página &P de &N" } });
    s.columns = cols.map((c) => ({ width: c.l }));
    const n = cols.length;
    [44, 5, 30, 18, 8].forEach((h, i) => { s.getRow(i + 1).height = h; });
    for (let i = 1; i <= n; i++) { s.getCell(1, i).fill = cor(AZUL); s.getCell(2, i).fill = cor(OURO); }
    s.addImage(img, { tl: { col: 0.15, row: 0.17 }, ext: { width: 39 * marca.prop, height: 39 }, editAs: "absolute" });
    s.mergeCells(3, 1, 3, n); s.mergeCells(4, 1, 4, n);
    s.getCell(3, 1).value = titulo; s.getCell(3, 1).font = { name: "Calibri", size: 17, bold: true, color: { argb: "FF" + TINTA } }; s.getCell(3, 1).alignment = { vertical: "bottom" };
    s.getCell(4, 1).value = `${r.recorte}   |   ${p.resumo}   |   Emitido em ${quando(new Date().toISOString())} por ${r.quem}`; s.getCell(4, 1).font = { name: "Calibri", size: 10, color: { argb: "FF" + MUDO } };
    const h = s.getRow(6); h.height = 24;
    cols.forEach((c, i) => { const x = h.getCell(i + 1); x.value = c.t; x.fill = cor(AZUL); x.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } }; x.alignment = { vertical: "middle", horizontal: c.meio ? "center" : "left", indent: c.meio ? 0 : 1 }; });
    linhas.forEach((o, k) => {
      const row = s.getRow(7 + k); let alt = 1;
      cols.forEach((c, i) => {
        const x = row.getCell(i + 1), v = c.v(o as never); x.value = v === "" ? null : (v as string); if (c.fmt) x.numFmt = c.fmt;
        x.font = { name: "Calibri", size: 11, bold: i === 0, color: { argb: "FF" + TINTA } }; x.alignment = { vertical: "middle", horizontal: c.meio ? "center" : "left", indent: c.meio ? 0 : 1, wrapText: true }; x.border = { bottom: { style: "thin", color: { argb: "FF" + LINHA } } };
        if (k % 2) x.fill = cor(ZEBRA);
        if (c.t === "BID" && v) { x.fill = cor(v === BID.ok ? "DDF2E4" : "FBE0DD"); x.font = { ...x.font, bold: true, color: { argb: v === BID.ok ? "FF14633A" : "FFA31D15" } }; }
        if (typeof v === "string") alt = Math.max(alt, v.split("\n").reduce((m, q) => m + Math.max(1, Math.ceil(q.length / (c.l * 0.95))), 0));
      });
      row.height = Math.min(Math.max(22, alt * 15.5 + 5), 400);
    });
    if (linhas.length) s.autoFilter = { from: { row: 6, column: 1 }, to: { row: 6 + linhas.length, column: n } };
  };
  folha<Atleta>("Atletas", `Relação de atletas, ${r.onde}`, [
    { t: "Atleta", l: 32, v: (a: Atleta) => a.nome }, ...(p.varias ? [{ t: "Categoria", l: 13, v: (a: Atleta) => cat(a.categoria)!.nome }] : []), { t: "Posições", l: 28, v: (a: Atleta) => a.posicoes.join(" / ") },
    ...(p.sits ? [{ t: "Situação", l: 15, v: (a: Atleta) => SIT[a.status] }] : []), { t: "BID", l: 17, v: (a: Atleta) => (a.status === "elenco" ? BID[a.bid ?? "pend"] : ""), meio: true }, ...(p.aloja ? [{ t: "Alojamento", l: 15, v: alojado, meio: true }] : []),
    { t: "Entrada", l: 13, v: (a: Atleta) => dia(a.entrada), fmt: "dd/mm/yyyy", meio: true }, ...(r.notas ? [{ t: "Anotações", l: 12, v: (a: Atleta) => p.notas(a).length, meio: true }] : []), ...(p.disp ? [{ t: "Motivo da dispensa", l: 55, v: p.motivo }] : [])], p.l);
  if (p.todas.length) folha<{ a: Atleta; n: Anotacao }>("Anotações", `Anotações, ${r.onde}`, [
    { t: "Atleta", l: 32, v: ({ a }: { a: Atleta }) => a.nome }, { t: "Categoria", l: 13, v: ({ a }: { a: Atleta }) => cat(a.categoria)!.nome }, { t: "Data", l: 18, v: ({ n }: { n: Anotacao }) => quando(n.criado) }, { t: "Por", l: 24, v: ({ n }: { n: Anotacao }) => n.por }, { t: "Anotação", l: 75, v: ({ n }: { n: Anotacao }) => n.texto }], p.todas);
  return new File([await w.xlsx.writeBuffer()], arquivo(r, "xlsx"), { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
