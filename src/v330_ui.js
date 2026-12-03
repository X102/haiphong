/* =============================== BẢN 3.30: SẮP XẾP BẢNG THEO CỘT =============================== */
/* Mọi bảng có hàng tiêu đề (toàn ô th) và từ 2 hàng dữ liệu: nhấp tiêu đề cột (hoặc Enter khi đang chọn) để xếp tăng dần, nhấp lần nữa giảm dần,
   lần ba về thứ tự gốc. Kiểu cột tự nhận: số (cả số nằm trong chữ: «20.86925, 106.83228», «12.5 %», dấu −), ngày (dd/mm/yyyy, yyyy-mm-dd),
   chữ (so theo ngôn ngữ đang chọn, số trong chữ so theo giá trị). Ô trống luôn xuống cuối; hàng tổng («Tổng», «Total», «Итого»…) và hàng gộp ô
   giữ ở cuối. Bảng được vẽ lại với cùng tiêu đề thì giữ cách xếp đã chọn. Bảng dài có data-xem="N": chỉ hiện N dòng đầu theo thứ tự đang xếp,
   có nút hiện tất cả. Bảng xếp theo dữ liệu (data-xep="tên", tiêu đề có data-k): mô-đun xếp toàn bộ dữ liệu rồi vẽ lại, dùng cho bảng chỉ hiện
   một phần (vùng biến động). Bảng không muốn xếp: data-khong-xep. */
const XEP = {nho: {}, dl: {}, cho: false};
const XEP_TONG = /^(tổng|cộng|toàn bộ|tất cả|total|sum|all|итого|всего|сумма)\b/i;
function xepSo(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
function xepChu(a, b) { return String(a).localeCompare(String(b), typeof LANG !== "undefined" ? LANG : "vi", {numeric: true, sensitivity: "base"}); }
function xepDS(ds, f, d) {                                // xếp một mảng dữ liệu theo khoá f (số hoặc chữ), giá trị rỗng luôn cuối, giữ thứ tự khi bằng nhau
  const s = d === "giam" ? -1 : 1;
  return ds.map((x, i) => ({x, i, v: f(x)})).sort((p, q) => { const a = p.v, b = q.v, ra = a == null || a === "" || (typeof a === "number" && !isFinite(a)), rb = b == null || b === "" || (typeof b === "number" && !isFinite(b));
    if (ra || rb) return ra && rb ? p.i - q.i : ra ? 1 : -1; const c = typeof a === "number" && typeof b === "number" ? xepSo(a, b) : xepChu(a, b); return c ? s * c : p.i - q.i; }).map(o => o.x);
}
function xepGiaTri(td) {                                  // {n} số, {d} ngày, {s} chữ, hoặc null khi trống
  if (!td) return null;
  if (td.dataset && td.dataset.v != null) { const v = td.dataset.v; return v === "" ? null : /^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(v) ? {n: +v} : {s: v}; }
  const s = td.textContent.replace(/\s+/g, " ").trim();
  if (!s) { const c = td.querySelector && td.querySelector('input[type="checkbox"]'); return c ? {n: c.checked ? 1 : 0} : null; }
  if (/^[…—–\-?]+$/.test(s)) return null;
  let m = s.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/); if (m) return {d: Date.UTC(+m[3], +m[2] - 1, +m[1]), s};
  m = s.match(/\b(\d{4})-(\d{2})-(\d{2})\b/); if (m) return {d: Date.UTC(+m[1], +m[2] - 1, +m[3]), s};
  m = s.replace(/[\u2212\u2012]/g, "-").match(/[-+]?\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?/);
  if (m) { let t = m[0].replace(/[ \u00a0\u202f]/g, ""); t = /,\d+$/.test(t) && t.indexOf(".") < 0 ? t.replace(",", ".") : t.replace(/,/g, ""); const n = parseFloat(t); if (isFinite(n)) return {n, s}; }
  return {s};
}
function xepCot(r, c) { let k = 0; for (const td of r.cells) { const n = td.colSpan || 1; if (c >= k && c < k + n) return n > 1 ? null : td; k += n; } return null; }
function xepTieuDe(tb) {                                  // hàng tiêu đề (hàng đầu tiên toàn ô th), các hàng dữ liệu và hàng giữ cuối
  if (!tb || !tb.rows || tb.hasAttribute("data-khong-xep") || tb.closest("[data-khong-xep]")) return null;
  const rows = [...tb.rows]; let hd = null;
  for (const r of rows) { if (r.parentNode && r.parentNode.tagName === "TFOOT") continue; const c = [...r.cells]; if (c.length && c.every(x => x.tagName === "TH")) { hd = r; break; } if (c.some(x => x.tagName === "TD")) break; }
  if (!hd) return null;
  const nCot = [...hd.cells].reduce((s, x) => s + (x.colSpan || 1), 0), du = [], cuoi = [];
  for (const r of rows) { if (r === hd || r.rowIndex < hd.rowIndex || !r.cells.length) continue; const p = r.parentNode && r.parentNode.tagName;
    const c = [...r.cells]; if (c.every(x => x.tagName === "TH")) return null;   // có hàng tiêu đề nhóm ở giữa: không xếp để khỏi vỡ nhóm
    const nr = c.reduce((s, x) => s + (x.colSpan || 1), 0);
    if (p === "TFOOT" || p === "THEAD" || nr !== nCot || c.some(x => (x.colSpan || 1) > 1) || XEP_TONG.test(((c.find(x => x.textContent.trim()) || c[0]).textContent || "").trim()) || r.classList.contains("tong")) cuoi.push(r); else du.push(r); }
  return du.length >= 2 ? {hd, du, cuoi, nCot} : null;
}
function xepKhoa(tb, hd) { const ch = tb.closest("[id]"); return (ch ? ch.id : "") + "|" + [...hd.cells].map(x => x.textContent.trim()).join("¦"); }
function xepDanhDau(tb) {                                 // đánh dấu cột xếp được (con trỏ, tiêu đề gợi ý), áp lại cách xếp đã nhớ, giới hạn dòng
  if (tb.dataset.xep) { tb.classList.add("xep-duoc"); tb.querySelectorAll("th[data-k]").forEach(th => { th.dataset.xepC = th.dataset.k; if (!th.title) th.title = T("nhấp để sắp xếp: tăng dần, giảm dần, về thứ tự gốc"); th.tabIndex = 0; }); return; }
  const X = xepTieuDe(tb); if (!X) return; tb.classList.add("xep-duoc"); let c = 0;
  [...X.hd.cells].forEach(th => { const n = th.colSpan || 1; if (n === 1 && th.textContent.trim() && !th.querySelector("input,select,button,textarea") && !th.classList.contains("khong-xep")) {
      th.dataset.xepC = c; if (!th.title) th.title = T("nhấp để sắp xếp: tăng dần, giảm dần, về thứ tự gốc"); th.tabIndex = 0; } c += n; });
  const nho = XEP.nho[xepKhoa(tb, X.hd)]; if (nho && !tb.__xepDa) xepApDung(tb, nho.c, nho.d, true);
  else xepGioiHan(tb);
}
function xepApDung(tb, c, d, imLang) {                    // xếp các hàng dữ liệu theo cột c; d: "tang" | "giam" | null (thứ tự gốc)
  const X = xepTieuDe(tb); if (!X) return; tb.__xepDa = true;
  X.du.forEach((r, i) => { if (r.dataset.xepGoc == null) r.dataset.xepGoc = i; });
  let thu;
  if (!d) thu = X.du.slice().sort((a, b) => a.dataset.xepGoc - b.dataset.xepGoc);
  else {
    const gt = X.du.map(r => xepGiaTri(xepCot(r, c))), co = gt.filter(Boolean), nD = co.filter(v => v.d != null).length, nN = co.filter(v => v.n != null).length;
    const kieu = co.length && nD >= 0.6 * co.length ? "d" : co.length && nN >= 0.6 * co.length ? "n" : "s";
    const khoa = new Map(X.du.map((r, i) => { const v = gt[i]; return [r, !v ? null : kieu === "d" ? (v.d != null ? v.d : null) : kieu === "n" ? (v.n != null ? v.n : null) : (v.s != null ? v.s : String(v.n))]; }));
    thu = xepDS(X.du.slice().sort((a, b) => a.dataset.xepGoc - b.dataset.xepGoc), r => khoa.get(r), d);
  }
  const cha = X.du[0].parentNode; thu.concat(X.cuoi.filter(r => r.parentNode === cha)).forEach(r => cha.appendChild(r));
  X.hd.querySelectorAll("th").forEach(th => { delete th.dataset.xepDang; th.removeAttribute("aria-sort"); });
  const th = X.hd.querySelector(`th[data-xep-c="${c}"]`); if (th && d) { th.dataset.xepDang = d; th.setAttribute("aria-sort", d === "tang" ? "ascending" : "descending"); }
  const k = xepKhoa(tb, X.hd); if (d) XEP.nho[k] = {c, d}; else delete XEP.nho[k];
  xepGioiHan(tb);
}
function xepGioiHan(tb) {                                 // data-xem="N": chỉ hiện N dòng đầu theo thứ tự đang xếp
  const N = +tb.dataset.xem; if (!N) return; const X = xepTieuDe(tb); if (!X) return;
  const het = tb.dataset.xemHet === "1"; X.du.forEach((r, i) => { r.style.display = het || i < N ? "" : "none"; });
  let e = tb.nextElementSibling; if (!e || !e.classList.contains("xep-them")) { e = document.createElement("div"); e.className = "xep-them"; tb.after(e); }
  if (X.du.length <= N) { e.remove(); return; }
  e.innerHTML = `${esc(het ? T("đang hiện cả {n} dòng", {n: X.du.length}) : T("đang hiện {a} / {n} dòng theo thứ tự đang xếp", {a: N, n: X.du.length}))} <button type="button">${esc(het ? T("thu gọn") : T("hiện tất cả"))}</button>`;
  e.querySelector("button").onclick = ev => { ev.stopPropagation(); tb.dataset.xemHet = het ? "" : "1"; xepGioiHan(tb); };
}
function xepBam(th) {
  const tb = th.closest("table"); if (!tb) return;
  const cu = th.dataset.xepDang, moi = !cu ? "tang" : cu === "tang" ? "giam" : null;
  if (tb.dataset.xep) { const f = XEP.dl[tb.dataset.xep]; if (f) f(th.dataset.k, moi); return; }
  xepApDung(tb, +th.dataset.xepC, moi);
}
document.addEventListener("click", ev => {
  const th = ev.target.closest && ev.target.closest("th[data-xep-c]"); if (!th) return;
  if (ev.target.closest("input,select,button,textarea,a,label")) return; xepBam(th);
}, true);                                                 // pha bắt: các bảng nổi chặn lan sự kiện nhấp (Leaflet) nên phải bắt từ trên xuống
document.addEventListener("keydown", ev => {
  if (ev.key !== "Enter" && ev.key !== " ") return; const th = ev.target.closest && ev.target.closest("th[data-xep-c]"); if (!th || ev.target !== th) return; ev.preventDefault(); xepBam(th);
}, true);
function xepQuet(goc) { (goc.tagName === "TABLE" ? [goc] : [...goc.getElementsByTagName("table")]).forEach(tb => { try { xepDanhDau(tb); } catch (e) { /* bảng lạ: bỏ qua */ } }); }
(function xepTao() {
  const st = document.createElement("style");
  st.textContent = `table.xep-duoc th[data-xep-c]{cursor:pointer;user-select:none}table.xep-duoc th[data-xep-c]:hover{background:rgba(11,99,206,.08)}
    table.xep-duoc th[data-xep-c]:focus-visible{outline:2px solid #0b63ce;outline-offset:-2px}
    th[data-xep-dang="tang"]::after{content:" ▲";font-size:.75em;color:#0b63ce}th[data-xep-dang="giam"]::after{content:" ▼";font-size:.75em;color:#0b63ce}
    .xep-them{font-size:11.5px;color:#475467;margin:3px 0 6px}.xep-them button{margin-left:4px}`;
  document.head.appendChild(st);
  const bang = new Set(), lam = () => { XEP.cho = false; const ds = [...bang]; bang.clear(); ds.forEach(n => { if (n.isConnected) xepQuet(n); }); };
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1 || n.tagName === "IMG" || n.tagName === "CANVAS") continue;
      if (n.tagName === "TABLE" || n.tagName === "TR" || n.tagName === "TBODY" || n.getElementsByTagName("table").length) bang.add(n.tagName === "TR" || n.tagName === "TBODY" ? n.closest("table") || n : n); }
    if (bang.size && !XEP.cho) { XEP.cho = true; Promise.resolve().then(lam); } }).observe(document.body, {childList: true, subtree: true});
  xepQuet(document.body);
})();

/* ---------------- bảng vùng biến động (hồi quy chỉ số): xếp toàn bộ dữ liệu rồi vẽ lại ---------------- */
XEP.dl.hqv = async (k, d) => {
  HQV.xep = d ? {k, d} : null; const K = HQ.kq, ky = typeof hqKyDang === "function" ? hqKyDang() : null;
  if (d && k === "tg" && K && ky) { await hqVbdDuTG(K, ky, hqVbdDS(K, ky).ds, 500); hqTT(""); }   // thời điểm chưa tính thì tính trước (tối đa 500 vùng, như CSV)
  hqVbdVe();
};
