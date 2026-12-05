// Fiches de connexion en PDF (2026.11.27-3) : généré dans le navigateur, sans service extérieur.
// A4 portrait, 8 fiches par page (2 × 4), pointillés de découpe, noir et blanc, QR code vectoriel.
// Fonctionne partout (ordinateur, Android, iPhone/iPad, appli ajoutée à l'écran d'accueil),
// contrairement à window.print() qui est ignoré sur beaucoup de téléphones.
import { qrMatrix } from "./qr.js?v=2026.11.28-8";

const MM = 72 / 25.4, PW = 595.28, PH = 841.89;
// Largeurs Helvetica (‰ d'em) pour les caractères courants ; défaut 556
const HW = { "…":1000, " ":278, "'":191, ",":278, ".":278, ":":278, "-":333, "(":333, ")":333, "/":278, "i":222, "j":222, "l":222, "f":278, "t":278, "r":333, "I":278, "J":500,
  "m":833, "w":722, "M":833, "W":944, "O":778, "Q":778, "G":778, "C":722, "D":722, "H":722, "N":722, "U":722, "R":722, "A":667, "B":667, "E":667, "K":667, "P":667, "S":667, "V":667, "X":667, "Y":667, "F":611, "T":611, "Z":611, "L":556, "c":500, "k":500, "s":500, "v":500, "x":500, "y":500, "z":500 };
const strip = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
const widthPt = (s, size, bold) => { let w = 0; for (const ch of strip(String(s))) w += HW[ch] || 556; return w / 1000 * size * (bold ? 1.06 : 1); };
// Texte → octets WinAnsi (accents français conservés), échappement PDF
const W1252 = { "…":0x85, "Œ":0x8c, "œ":0x9c, "’":0x92, "‘":0x91, "“":0x93, "”":0x94, "–":0x96, "—":0x97, "€":0x80, "Ÿ":0x9f };
function pdfStr(s) { let o = "";
  for (const ch of String(s)) { let c = ch.codePointAt(0);
    if (W1252[ch]) c = W1252[ch]; else if (c > 255 || (c < 32)) c = 63;
    const b = String.fromCharCode(c); o += (b === "(" || b === ")" || b === "\\") ? "\\" + b : b; }
  return "(" + o + ")"; }
function fit(s, max, size, bold) { s = String(s); if (widthPt(s, size, bold) <= max) return s;
  while (s.length > 1 && widthPt(s + "…", size, bold) > max) s = s.slice(0, -1); return s + "…"; }

// fiches : [{nom, classe, pseudo, mdp, url}]
export function fichesPdf(fiches) {
  const X0 = 12 * MM, Y0 = 14.5 * MM, CW = 93 * MM, CH = 67 * MM, PAD = 5 * MM, QR = 34 * MM;
  const pages = [];
  for (let p = 0; p < fiches.length; p += 8) {
    const L = fiches.slice(p, p + 8); let c = "0 g 0 G\n";
    // Pointillés de découpe : bord haut et gauche de chaque fiche, + bord droit / bas s'il n'y a pas de voisine
    c += "0.85 w [4 3] 0 d\n";
    const seg = (x1, y1, x2, y2) => { c += `${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S\n`; };
    L.forEach((f, i) => { const col = i % 2, row = Math.floor(i / 2), x = X0 + col * CW, yt = PH - Y0 - row * CH, yb = yt - CH;
      seg(x, yt, x + CW, yt); seg(x, yt, x, yb);
      if (col === 1 || i === L.length - 1) seg(x + CW, yt, x + CW, yb);
      if (i + 2 >= L.length) seg(x, yb, x + CW, yb); });
    c += "[] 0 d\n";
    L.forEach((f, i) => { const col = i % 2, row = Math.floor(i / 2), x = X0 + col * CW + PAD, top = PH - Y0 - row * CH - 4 * MM, inner = CW - 2 * PAD;
      const txt = (font, size, tx, ty, s) => { c += `BT /${font} ${size} Tf ${tx.toFixed(2)} ${ty.toFixed(2)} Td ${pdfStr(s)} Tj ET\n`; };
      // En-tête + filet
      txt("F2", 8.5, x, top - 8, "CARNET D'ENTRAÎNEMENT EPS");
      c += `0.85 w ${x.toFixed(2)} ${(top - 11.5).toFixed(2)} m ${(x + inner).toFixed(2)} ${(top - 11.5).toFixed(2)} l S\n`;
      // QR code à droite
      const M = qrMatrix(f.url, "M"), n = M.length, q = 4, mod = QR / (n + 2 * q), qx = x + inner - QR, qy = top - 15 - QR;
      let r = ""; M.forEach((line, yy) => line.forEach((on, xx) => { if (on) r += `${(qx + (xx + q) * mod).toFixed(3)} ${(qy + QR - (yy + q + 1) * mod).toFixed(3)} ${mod.toFixed(3)} ${mod.toFixed(3)} re\n`; }));
      c += r + "f\n";
      // Textes à gauche
      const tw = inner - QR - 3 * MM; let y = top - 30;
      const nom = f.nom || "Nom : ……………………";
      let ns = 11.5; while (ns > 8 && widthPt(nom, ns, true) > tw) ns -= 0.5;
      txt("F2", ns, x, y, fit(nom, tw, ns, true)); y -= 16;
      txt("F1", 10.5, x, y, "Classe : "); txt("F2", 10.5, x + widthPt("Classe : ", 10.5), y, fit(f.classe, tw - widthPt("Classe : ", 10.5), 10.5, true)); y -= 16;
      txt("F1", 10.5, x, y, "Pseudo :"); y -= 14;
      // 2026.12.05-3 : Helvetica gras espacé (le « 1 » a son crochet, le « l » est un simple trait) au lieu de Courier où ils se ressemblent
      const ident = (s, size) => { s = String(s); let k = size; const sp = () => k * 0.12; while (k > 8 && widthPt(s, k, true) + sp() * s.length > tw) k -= 0.5;
        c += `BT /F2 ${k} Tf ${sp().toFixed(2)} Tc ${x.toFixed(2)} ${y.toFixed(2)} Td ${pdfStr(s)} Tj 0 Tc ET\n`; };
      ident(f.pseudo, 13); y -= 16;
      txt("F1", 10.5, x, y, "Mot de passe :"); y -= 14;
      ident(f.mdp, 13);
      // Consigne en bas + filet
      const yb = PH - Y0 - (row + 1) * CH + 4 * MM;
      c += `0.85 w ${x.toFixed(2)} ${(yb + 21).toFixed(2)} m ${(x + inner).toFixed(2)} ${(yb + 21).toFixed(2)} l S\n`;
      txt("F4", 8.5, x, yb + 11, "Garde cette fiche, ne la montre à personne.");
      txt("F4", 8.5, x, yb + 1, "Scanne le QR code pour te connecter.");
    });
    pages.push(c);
  }
  // Assemblage du fichier PDF
  const objs = [];
  const add = s => { objs.push(s); return objs.length; };
  const fonts = { F1: "Helvetica", F2: "Helvetica-Bold", F3: "Courier-Bold", F4: "Helvetica-Oblique" };
  const fontIds = Object.entries(fonts).map(([k, v]) => [k, add(`<< /Type /Font /Subtype /Type1 /BaseFont /${v} /Encoding /WinAnsiEncoding >>`)]);
  const res = `<< /Font << ${fontIds.map(([k, id]) => `/${k} ${id} 0 R`).join(" ")} >> >>`;
  const pagesId = objs.length + 1; objs.push(null);
  const kids = pages.map(content => { const cid = add(`<< /Length ${content.length} >>\nstream\n${content}endstream`);
    return add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources ${res} /Contents ${cid} 0 R >>`); });
  objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + " 0 R").join(" ")}] /Count ${kids.length} >>`;
  const catId = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
  let out = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root ${catId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const bytes = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return new Blob([bytes], { type: "application/pdf" });
}
