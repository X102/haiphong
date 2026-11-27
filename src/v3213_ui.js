/* ===================== bản 3.21.3: Giám sát toàn diện nhiều nguồn ảnh một lần, đối chiếu các nguồn =====================
   - Nguồn chính (như cũ) + các nguồn thêm (ô tích). Chạy lần lượt từng nguồn trên cùng một vùng, cùng khoảng năm (mỗi nguồn tự bắt đầu
     từ năm có ảnh), cùng các chỉ số (chỉ số nào nguồn nào có băng thì tính ở nguồn đó).
   - Kết quả: thẻ chuyển nguồn; khung «Đối chiếu các nguồn ảnh»: với mặt nước và từng chỉ số chung (NDVI ≈ NDVI MODIS, EVI ≈ EVI MODIS,
     LST Landsat ≈ LST ban ngày MODIS) so hướng thay đổi, mức ý nghĩa, nhịp biến động theo năm (hệ số tương quan trên các năm chung);
     các nguồn độc lập cùng kết quả thì kết luận được củng cố, mâu thuẫn thì cảnh báo.
   - Ước lượng bộ nhớ kết quả của mọi nguồn; quá giới hạn thì không chạy (tránh tràn bộ nhớ, treo tab). */

/* ---------------- ① chọn nguồn thêm ---------------- */
(function gs3213Tao() {
  const sel = gs$("gsNguon"); if (!sel) return;
  sel.insertAdjacentHTML("afterend", `<span data-t="ngThem"></span><span id="gsNgThem"></span>`);
  const kq = gs$("gsKQ"); if (kq) kq.insertAdjacentHTML("afterbegin", `<div id="gsNgW" hidden><div class="vg-tab" id="gsNgTab"></div>
    <details id="gsSoW" open><summary data-t="soT"></summary><div id="gsSo"></div></details></div>`);
  const st = document.createElement("style");
  st.textContent = "#gsNgThem{display:flex;flex-wrap:wrap}#gsNgTab button .mu{font-size:10.5px}#gsNgTab button.on .mu{color:#e9d5ff}#gsSo table{font-size:11px}#gsSoW{margin:4px 0 8px}#gsSoW>summary{font-weight:600}";
  document.head.appendChild(st);
  const P = gs$("gsP");
  P.addEventListener("change", e => { if (e.target.closest("#gsNgThem")) { gsDoc(); gsVeNam(); gsVeCS(); gsHien(); } });
  sel.addEventListener("change", () => { gsVeNgThem(); gsDoc(); gsVeNam(); gsVeCS(); gsHien(); });
  P.addEventListener("click", e => { const b = e.target.closest("[data-gng]"); if (!b) return; const K = (GS.kqs || [])[+b.dataset.gng]; if (!K || K === GS.kq) return;
    GS.iKq = +b.dataset.gng; GS.kq = K; GS.xem = null; gsVeHet(); });
  gsVeNgThem();
})();
function gsVeNgThem() {
  const e = gs$("gsNgThem"); if (!e) return; const chon = new Set(GS.o.dsNg || []);
  e.innerHTML = Object.keys(GS_NG).filter(k => k !== GS.o.nguon).map(k => `<label class="gs-chip" title="${esc(T(GS_NG[k].ten))}"><input type="checkbox" value="${k}"${chon.has(k) ? " checked" : ""}>${esc(gsTenNg(k))}</label>`).join("");
}
const _gsChu3213 = gsChu;
gsChu = function () {
  _gsChu3213.apply(this, arguments); const w = gs$("gsP"); if (!w) return;
  w.querySelectorAll('[data-t="ngThem"]').forEach(x => { x.textContent = T("Nguồn thêm (đối chiếu)"); x.title = T("chạy thêm các nguồn này trên cùng vùng, cùng chỉ số, rồi so sánh kết quả giữa các nguồn"); });
  w.querySelectorAll('[data-t="soT"]').forEach(x => { x.textContent = T("Đối chiếu các nguồn ảnh"); });
  gsVeNgThem(); if (GS.kqs && GS.kqs.length > 1) gsVeNg();
};
const _gsDoc3213 = gsDoc;
gsDoc = function () {
  _gsDoc3213.apply(this, arguments); const e = gs$("gsNgThem");
  if (e) GS.o.dsNg = [...e.querySelectorAll("input:checked")].map(i => i.value).filter(n => n !== GS.o.nguon && GS_NG[n]);
  gsLuu();
};
gsVeNam = function () {                                 // năm: từ năm sớm nhất mà một nguồn đã chọn có ảnh (mỗi nguồn tự bắt đầu từ năm có ảnh)
  const ds = gsDsNg(GS.o), n0 = Math.min(...ds.map(ng => GS_NG[ng].nam0)), ny = new Date().getFullYear(), op = Array.from({length: ny - n0 + 1}, (_, k) => `<option>${n0 + k}</option>`).join("");
  gs$("gsA").innerHTML = gs$("gsB").innerHTML = op;
  GS.o.A = Math.max(n0, Math.min(ny, GS.o.A)); GS.o.B = Math.max(GS.o.A, Math.min(ny, GS.o.B)); gs$("gsA").value = GS.o.A; gs$("gsB").value = GS.o.B;
};
gsVeCS = function () {                                  // chỉ số dùng được nếu ít nhất một nguồn đã chọn có đủ băng; chú thích nguồn nào có
  const ds = gsDsNg(GS.o), chon = new Set(GS.o.cs), coO = id => ds.filter(ng => gsCsBien(id, ng)), nhieu = ds.length > 1;
  const nhan = id => { const q = coO(id); return q.length ? (nhieu && q.length < ds.length ? ` title="${esc(T("có ở: {d}", {d: q.map(gsTenNg).join(", ")}))}"` : "") : ` title="${esc(T("không nguồn nào đã chọn có đủ băng"))}"`; };
  gs$("gsCS").innerHTML = GS_NHOM.map(([nh, ten]) => { const dsC = GS_CS.filter(c => c.nhom === nh); if (!dsC.length) return "";
    return `<div class="gs-nhom" data-nhom="${nh}"><b>${esc(T(ten))}</b>` + dsC.map(c => { const ok = coO(c.id).length > 0, mot = ok && nhieu && coO(c.id).length < ds.length;
      return `<label class="gs-chip${ok ? "" : " tat"}"${nhan(c.id)}><input type="checkbox" value="${c.id}"${chon.has(c.id) && ok ? " checked" : ""}${ok ? "" : " disabled"}>${esc(T(c.ten))}${mot ? "<sup>*</sup>" : ""}</label>`; }).join("") +
      `<button type="button" data-nhomchon="${nh}" data-on="1">${esc(T("chọn nhóm"))}</button><button type="button" data-nhomchon="${nh}" data-on="0">${esc(T("bỏ"))}</button></div>`; }).join("") +
    (nhieu ? `<div class="gs-uoc">${esc(T("* chỉ một phần các nguồn đã chọn có chỉ số này (rê chuột để xem)"))}</div>` : "");
  const lib = []; if (typeof CS_GOC !== "undefined") Object.keys(CS_GOC).forEach(k => lib.push([k, k]));
  if (typeof CHISO_IDB !== "undefined" && CHISO_IDB) CHISO_IDB.ds.forEach(x => lib.push([`idb:${x.so}`, `${x.ten} · ${x.ten_day || ""}`]));
  ((ST.chiso && ST.chiso.tu) || []).forEach(u => lib.push([u.id, `${u.ten} (${T("tự nhập")})`]));
  gs$("gsThuVien").innerHTML = `<option value="">${esc(T("chỉ số khác trong thư viện ({n} chỉ số)…", {n: lib.length}))}</option>` + lib.filter(([id]) => coO(id).length).map(([id, t]) => `<option value="${esc(id)}">${esc(t)}</option>`).join("");
  gs$("gsThemDS").innerHTML = GS.o.them.map(id => { const d = gsCsDinh(id), ok = coO(id).length > 0; return d ? `<span class="gs-chip${ok ? "" : " tat"}">${esc(d.ten)} <button type="button" data-bo="${esc(id)}" style="padding:0 3px;min-height:0">×</button></span>` : ""; }).join("");
};
const _gsHien3213 = gsHien;
gsHien = function () {
  _gsHien3213.apply(this, arguments); const e = gs$("gsUoc"); if (!e || !e.textContent) return;
  const ds = gsDsNg(GS.o).filter(ng => GS_NG[ng].nam0 <= GS.o.B), tong = ds.reduce((s, ng) => { const U = gsUoc(GS.o, ng); return s + (U ? U.mbKq : 0); }, 0);
  if (ds.length > 1) e.textContent += " · " + T("{n} nguồn, chạy lần lượt; kết quả ~{m} MB", {n: ds.length, m: Math.round(tong)});
  else e.textContent += " · " + T("kết quả ~{m} MB", {m: Math.round(tong)});
  if (tong > GS_MB_TOI_DA) e.textContent += " " + T("(vượt giới hạn {g} MB: giảm số chỉ số, số nguồn, độ chi tiết lưới, hoặc dùng kỳ quý, năm)", {g: GS_MB_TOI_DA});
  else if (tong > GS_MB_NANG) e.textContent += " " + T("(nặng: nên giảm lưới hoặc dùng kỳ quý, năm)");
  e.style.color = tong > GS_MB_TOI_DA ? "#b42318" : tong > GS_MB_NANG ? "#b54708" : "";
};

/* ---------------- ② thẻ nguồn trong kết quả ---------------- */
function gsVeNg() {
  const w = gs$("gsNgW"); if (!w) return; const Ks = GS.kqs || []; w.hidden = Ks.length < 2; if (w.hidden) return;
  gs$("gsNgTab").innerHTML = Ks.map((K, i) => `<button type="button" data-gng="${i}" class="${K === GS.kq ? "on" : ""}">${esc(gsTenNg(K.ng))} <span class="mu">${Math.round(K.res)} m</span></button>`).join("");
  gs$("gsSo").innerHTML = GS.so ? gsSoHTML(GS.so, false) : "";
  const s = gs$("gsSoW").querySelector("summary"); if (s) s.textContent = T("Đối chiếu các nguồn ảnh") + (GS.so ? ` (${gsSoDem(GS.so)})` : "");
}

/* ---------------- ③ đối chiếu các nguồn ---------------- */
const GS_SO_CAP = {MOD_NDVI: "NDVI", MOD_EVI: "EVI", LSTD: "LST"};       // chỉ số tương đương giữa các nguồn
const GS_SO_MAU = ["#2563eb", "#dc2626", "#16a34a", "#9333ea", "#ea580c", "#0891b2", "#854d0e"];
function gsNamTV(K, y) { const o = {}; K.ky.forEach((p, k) => { const v = y[k]; if (v != null && v === v) (o[p.y] = o[p.y] || []).push(v); }); const r = {}; Object.keys(o).forEach(n => { r[n] = GSC.trungVi(o[n]); }); return r; }
function gsPearson(a, b) {
  const n = a.length; if (n < 3) return NaN; let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
  let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; sab += x * y; saa += x * x; sbb += y * y; }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : NaN;
}
function gsSoMot(K, c) {                                // một nguồn trong một mục đối chiếu (c = null: mặt nước)
  const DL = gsTinCayDL(K), chung = {ng: K.ng, res: K.res, nD: DL.nD, n: K.ky.length, tc: DL.muc, kDau: K.dau ? K.dau.nhan : "–", kCuoi: K.cuoi ? K.cuoi.nhan : "–"};
  if (!c) { const N_ = K.nuoc, d = N_.cuoiHa - N_.dauHa, pt = N_.dauHa > 0 ? d / N_.dauHa * 100 : 0, p = N_.mk.p;   // cùng quy tắc với phần kết luận mặt nước
    const muc = !(p === p) || !(N_.sen.b === N_.sen.b) ? "thieu" : p < 0.05 && Math.abs(pt) >= 5 ? "ro" : (p < 0.1 && Math.abs(pt) >= 3) || Math.abs(pt) >= 10 ? "dau_hieu" : "on_dinh";
    return Object.assign(chung, {dau: N_.dauHa, cuoi: N_.cuoiHa, tv: N_.tv, sen: N_.sen.b, p, muc, huong: muc === "ro" || muc === "dau_hieu" ? Math.sign(d) : 0, nam: gsNamTV(K, N_.ha), ha: true}); }
  const R = K.tk[c.id], m = gsMucDo(K, R);
  return Object.assign(chung, {c, dau: R.dau, cuoi: R.cuoi, sen: R.sen.b, p: R.mk.p, muc: m.muc, huong: m.muc === "ro" || m.muc === "dau_hieu" ? m.huong : 0, nam: gsNamTV(K, R.y), don: c.don || ""});
}
function gsSoDong(ds) {                                 // thong_nhat | cung_on_dinh | mau_thuan | mot_phan | thieu
  const co = ds.filter(d => d.muc !== "thieu"); if (co.length < 2) return "thieu";
  const tang = co.filter(d => d.huong > 0).length, giam = co.filter(d => d.huong < 0).length;
  return tang && giam ? "mau_thuan" : !tang && !giam ? "cung_on_dinh" : tang + giam === co.length ? "thong_nhat" : "mot_phan";
}
function gsSoNguon(Ks) {
  const muc = [], nuoc = Ks.filter(K => K.nuoc && K.nuoc.tv > 0);
  if (nuoc.length >= 2) muc.push({key: "nuoc", ha: true, ds: nuoc.map(K => gsSoMot(K, null))});
  const theo = {}; Ks.forEach(K => K.cs.filter(c => !c.an).forEach(c => { const k = GS_SO_CAP[c.id] || c.id; theo[k] = theo[k] || new Map(); if (!theo[k].has(K)) theo[k].set(K, c); }));
  Object.keys(theo).forEach(k => { if (theo[k].size < 2) return; const ds = [...theo[k]].map(([K, c]) => gsSoMot(K, c)); const c0 = (ds.find(d => d.c.id === k) || ds[0]).c; muc.push({key: k, c0, ds}); });
  muc.forEach(m => {
    m.dong = gsSoDong(m.ds); const rs = []; let nChung = 0;
    for (let i = 0; i < m.ds.length; i++) for (let j = i + 1; j < m.ds.length; j++) { const a = m.ds[i].nam, b = m.ds[j].nam, ys = Object.keys(a).filter(y => b[y] != null);
      if (ys.length >= 4) { const r = gsPearson(ys.map(y => a[y]), ys.map(y => b[y])); if (r === r) { rs.push(r); nChung = Math.max(nChung, ys.length); } } }
    m.r = rs.length ? Math.min(...rs) : NaN; m.nChung = nChung;
    const coT = m.ds.filter(d => d.muc === "ro").length;
    m.tc = m.dong === "thong_nhat" ? (coT && !(m.r < 0.5) ? "cao" : "vua") : m.dong === "cung_on_dinh" ? (m.ds.some(d => d.tc === "thap") ? "vua" : "cao") : m.dong === "mot_phan" ? (coT ? "vua" : "thap") : "thap";
  });
  return {ng: Ks.map(K => K.ng), muc: muc.filter(m => m.dong !== "thieu"), hong: (GS.hong || []).slice()};
}
function gsSoTen(m) { return m.key === "nuoc" ? T("Diện tích mặt nước") : gsTen(m.c0); }   // tên theo ngôn ngữ đang chọn
function gsSoDem(so) {
  const d = k => so.muc.filter(m => m.dong === k).length, a = d("thong_nhat") + d("cung_on_dinh");
  return so.muc.length ? T("{a}/{n} thống nhất", {a, n: so.muc.length}) + (d("mau_thuan") ? ", " + T("{b} mâu thuẫn", {b: d("mau_thuan")}) : "") : T("không có mục chung");
}
const GS_SO_KQ = {ro: ["tăng rõ", "giảm rõ"], dau_hieu: ["có dấu hiệu tăng", "có dấu hiệu giảm"]};
function gsSoKQ(d) { return d.muc === "on_dinh" ? T("ổn định") : d.muc === "thieu" ? T("thiếu dữ liệu") : T(GS_SO_KQ[d.muc][d.huong > 0 ? 0 : 1]); }
function gsSoGT(m, d, v) { return v == null || v !== v ? "–" : m.ha ? vnDT(v) : gsSo(v) + (d.don ? " " + d.don : ""); }
function gsSoChu(m) {                                   // -> {tieu, noi (html)}
  const ten = gsSoTen(m), ds = m.ds, tenNg = q => q.map(d => gsTenNg(d.ng)).join(", "), tang = ds.filter(d => d.huong > 0), giam = ds.filter(d => d.huong < 0), od = ds.filter(d => d.huong === 0 && d.muc !== "thieu");
  const kChu = h => (h > 0 ? T("tăng") : T("giảm"));
  let tieu, p;
  if (m.dong === "thong_nhat") { const h = tang.length ? 1 : -1; tieu = "✔ " + T("{t}: các nguồn thống nhất ({k})", {t: ten, k: kChu(h)});
    p = T("Mọi nguồn ({d}) cùng cho thấy {t} {k}. Các bộ cảm biến độc lập cho cùng kết quả nên kết luận được củng cố.", {d: tenNg(ds), t: gsThuong(ten), k: kChu(h)}); }
  else if (m.dong === "cung_on_dinh") { tieu = "✔ " + T("{t}: các nguồn cùng cho thấy ổn định", {t: ten}); p = T("Không nguồn nào thấy thay đổi đáng kể ({d}): có thể coi {t} ổn định trong thời kỳ này.", {d: tenNg(ds), t: gsThuong(ten)}); }
  else if (m.dong === "mau_thuan") { tieu = "⚠ " + T("{t}: các nguồn mâu thuẫn", {t: ten});
    p = T("{a} cho thấy tăng, {b} cho thấy giảm. Nguyên nhân thường gặp: khác kích thước điểm ảnh ({r}), khác ngày chụp và số ảnh quang đãng, khác băng phổ. Chưa nên kết luận; kiểm tra bằng ảnh độ phân giải cao hoặc thực địa.",
      {a: tenNg(tang), b: tenNg(giam), r: ds.map(d => Math.round(d.res) + " m").join(", ")}); }
  else { const doi = tang.length ? tang : giam; tieu = "◐ " + T("{t}: chỉ một phần nguồn thấy thay đổi", {t: ten});
    p = T("{a} thấy {t} {k}, còn {b} không thấy thay đổi rõ. Có thể thay đổi nhỏ hơn kích thước điểm ảnh của nguồn thô hơn, hoặc nguồn đó thiếu ảnh quang đãng. Kết luận chưa chắc chắn.",
      {a: tenNg(doi), t: gsThuong(ten), k: kChu(doi[0].huong), b: tenNg(od)}); }
  let noi = `<p>${esc(p)}</p>`;
  if (m.r === m.r) noi += `<p class="mu">${esc(m.r >= 0.7 ? T("Diễn biến theo năm của các nguồn cùng nhịp (r = {r}, {n} năm chung).", {r: m.r.toFixed(2), n: m.nChung})
    : m.r >= 0.4 ? T("Diễn biến theo năm của các nguồn khá cùng nhịp (r = {r}, {n} năm chung).", {r: m.r.toFixed(2), n: m.nChung})
    : T("Diễn biến theo năm của các nguồn không cùng nhịp (r = {r}, {n} năm chung): dao động giữa các năm chưa đáng tin, chỉ nên xem xu thế dài hạn.", {r: m.r.toFixed(2), n: m.nChung}))}</p>`;
  if (m.ha) { const tv = ds.map(d => d.tv).filter(v => v > 0), lo = Math.min(...tv), hi = Math.max(...tv), lech = lo > 0 ? (hi - lo) / lo * 100 : 0;
    if (lech >= 5) noi += `<p class="mu">${esc(T("Diện tích trung bình: {d}; chênh {p} % giữa các nguồn, chủ yếu do điểm ảnh ven bờ lẫn nước và đất ở nguồn có điểm ảnh lớn hơn.", {d: ds.map(d => `${gsTenNg(d.ng)} ${vnDT(d.tv)}`).join("; "), p: lech.toFixed(0)}))}</p>`; }
  return {tieu, noi};
}
function gsSoBang(m) {
  return `<table><tr><th>${T("Nguồn")}</th><th class="so">${T("lưới")}</th><th class="so">${T("kỳ dùng được")}</th><th class="so">${T("Đầu")}</th><th class="so">${T("Cuối")}</th><th class="so">${T("Mỗi năm")}</th><th class="so">p</th><th>${T("Đánh giá")}</th></tr>` +
    m.ds.map((d, i) => `<tr><td><i style="display:inline-block;width:10px;height:3px;background:${GS_SO_MAU[i % GS_SO_MAU.length]};vertical-align:3px;margin-right:4px"></i>${esc(gsTenNg(d.ng))}${d.c && d.c.id !== m.key ? ` <span class="mu">(${esc(gsTen(d.c))})</span>` : ""}</td>` +
      `<td class="so">${Math.round(d.res)} m</td><td class="so">${d.nD}/${d.n}</td><td class="so">${esc(gsSoGT(m, d, d.dau))} <span class="mu">${esc(d.kDau)}</span></td><td class="so">${esc(gsSoGT(m, d, d.cuoi))} <span class="mu">${esc(d.kCuoi)}</span></td>` +
      `<td class="so">${d.sen === d.sen ? (d.sen > 0 ? "+" : d.sen < 0 ? "−" : "") + esc(gsSoGT(m, d, Math.abs(d.sen))) : "–"}</td><td class="so">${esc(gsPchu(d.p))}</td><td>${esc(gsSoKQ(d))}</td></tr>`).join("") + "</table>";
}
function gsSvgSo(m) {                                   // trung vị theo năm của từng nguồn trên cùng một đồ thị
  const ys = [...new Set(m.ds.flatMap(d => Object.keys(d.nam).map(Number)))].sort((a, b) => a - b); if (ys.length < 2) return "";
  const W = 520, H = 178, L = 50, Rr = 12, Tp = 10, B = 44, v = m.ds.flatMap(d => Object.values(d.nam)).filter(x => x === x); if (!v.length) return "";
  let lo = Math.min(...v), hi = Math.max(...v); if (!(hi > lo)) { lo -= Math.abs(lo) * 0.1 || 1; hi += Math.abs(hi) * 0.1 || 1; } const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  const X = y => L + (y - ys[0]) / Math.max(1, ys[ys.length - 1] - ys[0]) * (W - L - Rr), Y = x => Tp + (hi - x) / (hi - lo) * (H - Tp - B);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" data-ten="doi_chieu_${esc(m.key)}" font-family="sans-serif" font-size="10">`;
  for (let k = 0; k <= 4; k++) { const x = lo + (hi - lo) * k / 4, yy = Y(x); s += `<line x1="${L}" x2="${W - Rr}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="#eaecf0"/><text x="${L - 4}" y="${(yy + 3).toFixed(1)}" text-anchor="end" fill="#667085">${esc(gsSo(x))}</text>`; }
  const buoc = Math.max(1, Math.ceil(ys.length / 10));
  ys.forEach((y, i) => { if (i % buoc === 0 || i === ys.length - 1) s += `<text x="${X(y).toFixed(1)}" y="${H - B + 13}" text-anchor="middle" fill="#667085">${y}</text>`; });
  s += `<text x="12" y="${(Tp + (H - Tp - B) / 2).toFixed(0)}" transform="rotate(-90 12 ${(Tp + (H - Tp - B) / 2).toFixed(0)})" text-anchor="middle" fill="#344054">${esc(m.ha ? T("ha") : gsSoTen(m))}</text>`;
  let lx = L;
  m.ds.forEach((d, i) => { const mau = GS_SO_MAU[i % GS_SO_MAU.length]; let duong = "", truoc = false;
    ys.forEach(y => { const val = d.nam[y]; if (val == null || val !== val) { truoc = false; return; } duong += `${truoc ? "L" : "M"}${X(y).toFixed(1)},${Y(val).toFixed(1)}`; truoc = true; s += `<circle cx="${X(y).toFixed(1)}" cy="${Y(val).toFixed(1)}" r="2.6" fill="${mau}"/>`; });
    if (duong) s += `<path d="${duong}" fill="none" stroke="${mau}" stroke-width="1.8"/>`;
    const nhan = `${gsTenNg(d.ng)} (${Math.round(d.res)} m)`; s += `<line x1="${lx}" x2="${lx + 16}" y1="${H - 12}" y2="${H - 12}" stroke="${mau}" stroke-width="2.5"/><text x="${lx + 20}" y="${H - 8.5}" fill="#344054">${esc(nhan)}</text>`;
    lx += 30 + nhan.length * 5.4; });
  return s + "</svg>";
}
function gsSoHTML(so, baoCao, svgFn) {                  // khung đối chiếu (bảng điều khiển và báo cáo)
  svgFn = svgFn || (x => x); const d = k => so.muc.filter(m => m.dong === k).length;
  let h = `<p class="gs-tom">${so.muc.length ? esc(T("Đối chiếu {n} nguồn ảnh ({d}): {a} mục thống nhất, {b} mâu thuẫn, {c} chỉ một phần nguồn thấy thay đổi.", {n: so.ng.length, d: so.ng.map(gsTenNg).join(", "), a: d("thong_nhat") + d("cung_on_dinh"), b: d("mau_thuan"), c: d("mot_phan")}))
    : esc(T("Các nguồn không có chỉ số chung để đối chiếu."))}</p>`;
  if (so.hong && so.hong.length) h += `<p class="mu sm">${esc(T("không chạy được: {d}", {d: so.hong.join("; ")}))}</p>`;
  so.muc.forEach(m => { const c = gsSoChu(m), g = gsSvgSo(m);
    h += gsThe("", c.tieu, c.noi + gsSoBang(m) + (g ? svgFn(g, T("{t}: trung vị theo năm của từng nguồn.", {t: gsSoTen(m)})) : ""), m.tc); });
  if (so.muc.length) h += `<p class="mu sm">${esc(T("Giá trị tuyệt đối khác nhau giữa các cảm biến (kích thước điểm ảnh, băng phổ, cách che mây), nên chủ yếu so hướng và nhịp thay đổi. Mỗi nguồn bắt đầu từ năm có ảnh; tương quan theo năm chỉ tính trên các năm chung."))}</p>`;
  return h;
}
function gsSoTom(so) {                                  // một đoạn ngắn cho phần kết luận của báo cáo
  if (!so.muc.length) return "";
  return `<p class="gs-tom"><b>${esc(T("Đối chiếu nguồn ảnh"))}:</b> ${esc(so.muc.map(m => `${gsSoTen(m)}: ${T({thong_nhat: "thống nhất", cung_on_dinh: "cùng ổn định", mau_thuan: "mâu thuẫn", mot_phan: "một phần"}[m.dong])}`).join("; "))}. ${esc(T("Chi tiết ở mục Đối chiếu các nguồn ảnh."))}</p>`;
}
