// Builds a shopping-list PDF in the browser. The list is drawn as a page image so Hebrew shows correctly,
// and pages are cut between rows, never through one.
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = v => `${Number(v).toFixed(2)} ₪`;

// groups: [{ title, place, lines: [{ name, qty, barcode, price, sum }], total, missing: [names] }]
function pageHtml({ heading, note, groups, grandTotal }) {
  const date = new Date().toLocaleDateString("he-IL", { day: "numeric", month: "numeric", year: "numeric" });
  const cell = "padding:7px 6px;border-bottom:1px solid #e2e8f0;vertical-align:middle;";
  const head = "padding:6px;border-bottom:2px solid #cbd5e1;font-weight:700;color:#475569;font-size:12px;text-align:right;";
  return `
  <div data-row style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #dc2626;padding-bottom:10px;margin-bottom:6px">
    <div>
      <div style="font-size:24px;font-weight:800">${esc(heading)}</div>
      <div style="font-size:12px;color:#64748b;margin-top:2px">פרסום המונים · השוואת מחירים · ${esc(date)}</div>
    </div>
    ${grandTotal != null ? `<div style="text-align:left"><div style="font-size:12px;color:#64748b">סה״כ לתשלום</div><div style="font-size:22px;font-weight:800;color:#15803d">${money(grandTotal)}</div></div>` : ""}
  </div>
  ${note ? `<div data-row style="font-size:12px;color:#64748b;margin-bottom:6px">${esc(note)}</div>` : ""}
  ${groups.map((g, gi) => `
    <div data-row style="margin-top:${gi ? 26 : 14}px;background:#f1f5f9;border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center">
      <div>
        <div style="font-size:17px;font-weight:800">${groups.length > 1 ? `${gi + 1}. ` : ""}${esc(g.title)}</div>
        ${g.place ? `<div style="font-size:12px;color:#475569;margin-top:2px">${esc(g.place)}</div>` : ""}
      </div>
      <div style="font-size:16px;font-weight:800">${money(g.total)}</div>
    </div>
    <table style="width:100%;border-collapse:collapse;margin-top:4px;font-size:13px">
      <thead><tr data-row>
        <th style="${head}width:26px"></th><th style="${head}">מוצר</th><th style="${head}width:52px">יחידות</th>
        <th style="${head}width:118px">ברקוד</th><th style="${head}width:84px">מחיר ליחידה</th><th style="${head}width:80px">סכום</th>
      </tr></thead>
      <tbody>${g.lines.map(l => `<tr data-row>
        <td style="${cell}"><span style="display:inline-block;width:14px;height:14px;border:1.5px solid #64748b;border-radius:3px"></span></td>
        <td style="${cell}font-weight:600">${esc(l.name)}</td>
        <td style="${cell}text-align:center;font-weight:700">${esc(l.qty)}</td>
        <td style="${cell}direction:ltr;text-align:right;color:#475569">${esc(l.barcode)}</td>
        <td style="${cell}">${money(l.price)}</td>
        <td style="${cell}font-weight:700">${money(l.sum)}</td>
      </tr>`).join("")}</tbody>
    </table>
    <div data-row style="text-align:left;font-weight:800;font-size:14px;padding:8px 6px">סה״כ ב${esc(g.title)}: ${money(g.total)}</div>
    ${g.missing?.length ? `<div data-row style="margin-top:4px;border:1px dashed #f59e0b;background:#fffbeb;border-radius:8px;padding:8px 10px;font-size:12px">
      <b>מוצרים שאין ברשת זו:</b> ${g.missing.map(esc).join(" · ")}</div>` : ""}
  `).join("")}`;
}

export async function downloadShoppingPdf({ fileName, footer, ...content }) {
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import("jspdf"), import("html2canvas")]);
  const box = document.createElement("div");
  box.dir = "rtl";
  box.style.cssText = "position:fixed;left:-10000px;top:0;width:760px;padding:4px 16px;background:#fff;color:#0f172a;font-family:Arial,'Segoe UI',sans-serif;line-height:1.35";
  box.innerHTML = pageHtml(content);
  document.body.appendChild(box);
  // The footer line (the disclaimer) is drawn once and placed at the bottom of every page.
  const foot = document.createElement("div");
  foot.dir = "rtl";
  foot.style.cssText = box.style.cssText + ";top:2000px;font-size:10px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:6px";
  foot.textContent = footer || "";
  if (footer) document.body.appendChild(foot);
  try {
    if (document.fonts?.ready) await document.fonts.ready;
    const canvas = await html2canvas(box, { scale: 2, backgroundColor: "#ffffff", logging: false });
    const footCanvas = footer ? await html2canvas(foot, { scale: 2, backgroundColor: "#ffffff", logging: false }) : null;
    const ratio = canvas.width / box.offsetWidth;
    const top = box.getBoundingClientRect().top;
    const cuts = [...box.querySelectorAll("[data-row]")].map(el => Math.round((el.getBoundingClientRect().bottom - top) * ratio));

    const pdf = new jsPDF({ unit: "pt", format: "a4" });
    const pageW = pdf.internal.pageSize.getWidth(), pageH = pdf.internal.pageSize.getHeight();
    const margin = 28, width = pageW - margin * 2;
    const pxPerPt = canvas.width / width;
    const footH = footCanvas ? footCanvas.height / (footCanvas.width / width) : 0;
    const footImg = footCanvas ? footCanvas.toDataURL("image/jpeg", 0.92) : null;
    const room = Math.floor((pageH - margin * 2 - (footH ? footH + 8 : 0)) * pxPerPt);
    let y = 0, page = 0;
    while (y < canvas.height - 2) {
      let end = Math.min(y + room, canvas.height);
      if (end < canvas.height) {
        const fit = cuts.filter(c => c > y + room * 0.3 && c <= end);
        if (fit.length) end = Math.max(...fit);
      }
      const slice = document.createElement("canvas");
      slice.width = canvas.width; slice.height = end - y;
      const ctx = slice.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(canvas, 0, y, canvas.width, end - y, 0, 0, canvas.width, end - y);
      if (page++) pdf.addPage();
      pdf.addImage(slice.toDataURL("image/jpeg", 0.92), "JPEG", margin, margin, width, (end - y) / pxPerPt);
      if (footImg) pdf.addImage(footImg, "JPEG", margin, pageH - margin - footH, width, footH);
      pdf.setFontSize(8); pdf.setTextColor(150);
      pdf.text(String(page), pageW / 2, pageH - 12, { align: "center" });
      y = end;
    }
    pdf.save(fileName);
  } finally {
    box.remove();
    foot.remove();
  }
}
