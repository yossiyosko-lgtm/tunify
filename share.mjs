import QRCode from "qrcode";
import { rank } from "./stats.mjs";
export const url = "https://created-byai.github.io/tunify/";
const fmt = (n) => n.toLocaleString("en-US");
export async function makeCard(p, { rows = [], id, failed }) {
  const mine =
    p.boardMode !== "private" && id != null && rows.find((r) => r.badge === id);
  const place = mine
    ? "מקום " + mine.place
    : p.boardMode === "private"
      ? "דירוג פרטי"
      : failed
        ? "דירוג לא זמין"
        : "ללא דירוג";
  const qr = await QRCode.toCanvas(url, { width: 136, margin: 2 });
  const s = p.stats;
  const top = rows.slice(0, 6);
  if (mine && !top.includes(mine)) top.push(mine);
  function paint(list, part = 0) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1440;
    const c = canvas.getContext("2d");
    const green = "#58ed9b",
      white = "#f7fff9",
      gray = "#aec0ba";
    const bg = c.createRadialGradient(100, 40, 0, 100, 40, 1100);
    bg.addColorStop(0, "#194f40");
    bg.addColorStop(1, "#091211");
    c.fillStyle = bg;
    c.fillRect(0, 0, 1080, 1440);
    function text(
      value,
      x,
      y,
      size,
      color = white,
      align = "right",
      width = 930,
    ) {
      c.textAlign = align;
      c.direction = align === "left" ? "ltr" : "rtl";
      c.font = "bold " + size + "px Arial, sans-serif";
      c.fillStyle = color;
      c.fillText(String(value), x, y, width);
    }
    function box(y, h, color) {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(60, y, 960, h, 26);
      c.fill();
    }
    text("tunify", 65, 116, 76, green, "left");
    text(new Date().toLocaleDateString("he-IL"), 1010, 107, 32, gray);
    for (let i = 0; i < 44; i++) {
      const h = 10 + 48 * Math.sin(i * 0.39) ** 2 * Math.cos(i * 0.12) ** 2;
      c.fillStyle = green;
      c.fillRect(375 + i * 9, 87 - h / 2, 5, h);
    }
    if (!part) {
      text(p.name, 1010, 222, 62, white, "right", 620);
      text(rank(p.totalScore).label, 70, 216, 40, green, "left", 320);
      box(265, 198, "#15382f");
      for (const [i, [value, label]] of [
        [fmt(p.totalScore), "נקודות"],
        [s.rounds ? Math.round((s.hits / s.rounds) * 100) + "%" : "—", "דיוק"],
        [place, "בטבלה"],
      ].entries()) {
        const x = 860 - i * 320;
        text(value, x, 356, i === 2 ? 46 : 62, green, "center", 290);
        text(label, x, 412, 32, white, "center");
      }
      text(
        s.hits +
          " זיהויים מתוך " +
          s.rounds +
          " סיבובים   ·   רצף שיא " +
          s.best,
        540,
        530,
        36,
        gray,
        "center",
      );
    }
    const y = part ? 200 : 630;
    text("טבלת המובילים", 1010, y, 48);
    text(part ? "עמוד " + (part + 1) : "הדירוג שלי", 70, y, 32, gray, "left");
    if (!list.length)
      text(
        failed ? "הטבלה אינה זמינה כרגע" : "עדיין אין תוצאות ציבוריות",
        540,
        853,
        42,
        gray,
        "center",
      );
    list.forEach((r, i) => {
      const pos = y + 33 + i * (list.length === 7 ? 84 : 96),
        me = r === mine,
        color = me ? "#08251b" : white;
      box(pos, list.length === 7 ? 78 : 84, me ? green : "#182623");
      text(r.place, 950, pos + 56, 40, me ? color : green, "center", 90);
      text(r.name, 854, pos + 56, 38, color, "right", 438);
      if (me) text("אני", 360, pos + 55, 32, color, "center");
      text(fmt(r.points), 100, pos + 56, 40, color, "left", 207);
    });
    c.drawImage(qr, 68, 1270);
    text("מי מצליח לעקוף אותי?", 1010, 1325, 45, green);
    text("created-byai.github.io/tunify/", 1010, 1385, 33, white);
    return canvas;
  }
  const first = paint(top);
  const image = new File(
    [await new Promise((resolve) => first.toBlob(resolve, "image/png"))],
    "Tunify.png",
    { type: "image/png" },
  );
  const text =
    "צברתי " +
    fmt(p.totalScore) +
    " נקודות ב־Tunify" +
    (mine ? " · מקום " + mine.place : "") +
    ". מי מצליח לעקוף אותי?\n" +
    url;
  async function pdf() {
    const { PDFDocument, PDFName, PDFString } = await import("pdf-lib");
    const doc = await PDFDocument.create();
    const rest = rows.filter((r) => !top.includes(r));
    for (let i = 0; i <= Math.ceil(rest.length / 10); i++) {
      const sheet = i ? paint(rest.slice((i - 1) * 10, i * 10), i) : first;
      const page = doc.addPage([540, 720]);
      page.drawImage(await doc.embedJpg(sheet.toDataURL("image/jpeg", 0.94)), {
        x: 0,
        y: 0,
        width: 540,
        height: 720,
      });
      const link = doc.context.register(
        doc.context.obj({
          Type: "Annot",
          Subtype: "Link",
          Rect: [25, 8, 515, 90],
          Border: [0, 0, 0],
          A: { S: "URI", URI: PDFString.of(url) },
        }),
      );
      page.node.set(PDFName.of("Annots"), doc.context.obj([link]));
    }
    return new File([await doc.save()], "Tunify.pdf", {
      type: "application/pdf",
    });
  }
  return { image, text, pdf };
}
