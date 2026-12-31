"use client";
import { useEffect, useRef, useState } from "react";
import type { CardData } from "@/lib/cards";
import { NAME, type Lang } from "@/lib/content";

// Bank-card size (85.6 x 54 mm) at 20 dots per mm. Drawn in the browser so that Hindi letters join correctly in the saved picture.
const W = 1712, H = 1080, INK = "#0e0b0a", GOLD = "#f26a1b", FRAME = "#c9a25e", IVORY = "#f7f1e8", PALE = "#cfc4b6";
const TITLE = "'Rozha One', serif", BODY = "'Anek Devanagari Variable', sans-serif";
const ARCH = "M0 1V.4C0 .34 .05 .3 .1 .3C.09 .23 .16 .17 .24 .18C.24 .11 .33 .07 .41 .09C.44 .05 .48 .04 .5 0C.52 .04 .56 .05 .59 .09C.67 .07 .76 .11 .76 .18C.84 .17 .91 .23 .9 .3C.95 .3 1 .34 1 .4V1Z";

function lines(c: CanvasRenderingContext2D, text: string, width: number) {
  const out: string[] = [];
  for (const word of text.split(/\s+/)) {
    const joined = out.length ? `${out[out.length - 1]} ${word}` : word;
    if (out.length && c.measureText(joined).width <= width) out[out.length - 1] = joined; else out.push(word);
  }
  return out;
}
// Largest size at which the text fits the width in at most `max` lines.
function fit(c: CanvasRenderingContext2D, text: string, font: string, from: number, to: number, width: number, max: number) {
  for (let size = from; ; size -= 4) {
    c.font = `${size}px ${font}`;
    const l = lines(c, text, width);
    if ((l.length <= max && l.every((x) => c.measureText(x).width <= width)) || size <= to) return { size, l: l.slice(0, max) };
  }
}

function draw(c: CanvasRenderingContext2D, card: CardData, lang: Lang) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), left = 96;
  c.clearRect(0, 0, W, H); c.fillStyle = INK; c.fillRect(0, 0, W, H); c.textBaseline = "alphabetic";
  // emblem, the same shape as components/Emblem.tsx
  c.save(); c.translate(left, 84); c.scale(1.9, 1.9); c.fillStyle = GOLD;
  const ray = new Path2D("M46.5 14 50 1l3.5 13z");
  for (let n = 0; n < 24; n++) { c.save(); c.translate(50, 50); c.rotate((n * Math.PI) / 12); c.translate(-50, -50); c.fill(ray); c.restore(); }
  c.beginPath(); c.arc(50, 50, 37, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(50, 50, 33, 0, 7); c.fill();
  c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `20px ${TITLE}`; c.fillText("रविदास", 50, 57); c.restore();
  c.textAlign = "left";
  c.fillStyle = IVORY; c.font = `64px ${TITLE}`; NAME[lang].replace(/ (?=अखाड़ा|Akhada)/, "\n").split("\n").forEach((x, i) => c.fillText(x, 316, 158 + i * 80));
  c.fillStyle = FRAME; c.fillRect(left, 330, 860, 3);
  c.fillStyle = GOLD; c.font = `600 40px ${BODY}`; c.fillText(t("सत्यापित सदस्य", "Verified member"), left, 420);
  const who = fit(c, card.name, TITLE, 116, 56, 860, 2); c.fillStyle = IVORY; who.l.forEach((x, i) => c.fillText(x, left, 420 + who.size * 1.3 * (i + 1)));
  c.fillStyle = PALE; c.font = `38px ${BODY}`; c.fillText(t("परिवार क्रमांक", "Family number"), left, 850);
  c.fillStyle = IVORY; c.font = `600 60px ${BODY}`; c.fillText(card.ref, left, 916);
  const at = fit(c, card.place, BODY, 42, 28, 480, 2); c.fillStyle = PALE; at.l.forEach((x, i) => c.fillText(x, 470, (at.l.length > 1 ? 866 : 912) + i * at.size * 1.25));
  c.font = `30px ${BODY}`; c.fillText(t("यह समिति का सदस्यता कार्ड है, सरकारी पहचान पत्र नहीं।", "This is a samiti membership card, not a government identity card."), left, 1006);
  // arch with the QR code on white, including the empty border that scanners need
  const bw = 540, x0 = W - bw - 84, y0 = 96, bh = 888;
  c.save(); c.translate(x0, y0); c.scale(bw, bh); c.fillStyle = "#fff"; c.fill(new Path2D(ARCH)); c.restore();
  const n = card.qr.length, m = Math.floor((bw - 20) / (n + 8)), side = m * n, qx = Math.round(x0 + (bw - side) / 2), qy = y0 + 372;
  c.fillStyle = "#000"; card.qr.forEach((row, y) => { for (let x = 0; x < n; x++) if (row[x] === "1") c.fillRect(qx + x * m, qy + y * m, m, m); });
  c.textAlign = "center"; c.fillStyle = INK; c.font = `600 34px ${BODY}`; c.fillText(t("कार्ड जांचने के लिए", "Scan to check"), x0 + bw / 2, y0 + 262); c.fillText(t("स्कैन करें", "this card"), x0 + bw / 2, y0 + 304);
  if (card.sample) {
    c.save(); c.translate(800, 790); c.rotate(-0.12); c.strokeStyle = c.fillStyle = GOLD; c.lineWidth = 6; c.font = `76px ${TITLE}`;
    const w = c.measureText(t("नमूना", "SAMPLE")).width; c.strokeRect(-w / 2 - 26, -72, w + 52, 104); c.fillText(t("नमूना", "SAMPLE"), 0, 0); c.restore();
  }
}

export default function IdCard({ card, lang }: { card: CardData; lang: Lang }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const box = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    const text = `${card.name}${card.place}${card.ref}${NAME[lang]}रविदास नमूना SAMPLE`;
    // Without this wait the picture could be saved in a plain substitute font.
    Promise.all([document.fonts.load(`60px 'Rozha One'`, text), document.fonts.load(`40px 'Anek Devanagari Variable'`, text), document.fonts.load(`600 40px 'Anek Devanagari Variable'`, text)]).catch(() => {}).then(() => {
      const c = box.current?.getContext("2d");
      if (live && c) { draw(c, card, lang); setReady(true); }
    });
    return () => { live = false; };
  }, [card, lang]);
  const save = () => box.current?.toBlob((b) => {
    if (!b) { setFailed(true); return; }
    const a = document.createElement("a"), url = URL.createObjectURL(b);
    a.href = url; a.download = `samiti-card-${card.ref}-${card.id}.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }, "image/png");
  return (
    <li className="idcard">
      <canvas ref={box} width={W} height={H} role="img" aria-label={t(`${card.name} का सदस्यता कार्ड, परिवार क्रमांक ${card.ref}`, `Membership card of ${card.name}, family number ${card.ref}`)} />
      <button type="button" className="btn dark" disabled={!ready} onClick={save}>{t("कार्ड डाउनलोड करें", "Download card")}</button>
      {failed && <p className="err" role="alert">{t("कार्ड नहीं बन सका। दूसरे ब्राउज़र में कोशिश करें।", "The card could not be saved. Try another browser.")}</p>}
    </li>
  );
}
export const PrintCards = ({ lang }: { lang: Lang }) => <button type="button" className="btn line ink noprint" onClick={() => window.print()}>{lang === "hi" ? "सभी कार्ड प्रिंट करें" : "Print all cards"}</button>;
