/* =============================== BẢN 3.35: CHỌN VÀ XOÁ VÙNG BIẾN ĐỘNG TRONG KẾT QUẢ HỒI QUY =============================== */
/* Thẻ «Vùng biến động» của Hồi quy chỉ số:
   - tích vùng bằng ô ở đầu dòng (dùng chung với «Bằng chứng ảnh»), Ctrl/Shift + nhấp viền vùng trên bản đồ, hoặc tích theo điều kiện
     (diện tích nhỏ hơn, R² thấp, chiều giảm/tăng, nước ↔ đất, thời điểm không rõ, trong khung nhìn, trong/ngoài một vùng nghiên cứu);
   - «Xoá vùng đã tích» và «Xoá vùng này» (ở phần chi tiết): điểm ảnh của vùng bị loại khỏi kết quả (không tính), mọi số liệu, bản đồ, bảng,
     nhận định, CSV, GeoJSON, KML, bằng chứng ảnh, báo cáo tính lại; số thứ tự các vùng còn lại giữ nguyên; trên bản đồ cấp biến động,
     chỗ đã xoá tô xám;
   - vẫn bị loại khi đổi ngưỡng, kiểm định (phân cấp lại); khôi phục từng vùng hoặc tất cả. */
const HQX = {dk: "nho", gt: 0.5, vung: ""};
function hqXoaApDung(K, ky) {                            // gọi từ hqPhanCap (v319) và sau mỗi lần xoá, khôi phục
  if (!ky.xoa) { ky.dtXoa = 0; return; }
  const g = K.g, ra = CORE.rowArea(g); let s = 0;
  for (let j = 0; j < g.h; j++) { const a = ra[j] / 1e4; for (let x = 0; x < g.w; x++) { const i = j * g.w + x; if (!ky.xoa[i]) continue; s += a; if (ky.cls[i]) ky.cls[i] = 0; } }
  ky.dtXoa = s;
}
function hqVbdTong(K, ky, V) {                            // tổng số vùng, diện tích sau khi đổi danh sách
  const g = K.g, ra = CORE.rowArea(g), tong = l => V.ds.filter(d => d.loai === l).reduce((s, d) => s + d.ha, 0);
  V.nGiam = V.ds.filter(d => d.loai === "giam").length; V.nTang = V.ds.filter(d => d.loai === "tang").length; V.haGiam = tong("giam"); V.haTang = tong("tang");
  let haND = 0, haDN = 0;
  if (ky.nuoc) for (let j = 0; j < g.h; j++) { const a = ra[j] / 1e4; for (let x = 0; x < g.w; x++) { const i = j * g.w + x, k = ky.cls[i]; if (!k || k === 3) continue; if (ky.nuoc[i] === 2) haND += a; else if (ky.nuoc[i] === 3) haDN += a; } }
  V.haND = haND; V.haDN = haDN;
}
function hqXoaVung(ids) {                                 // -> số vùng đã xoá
  const K = HQ.kq, ky = hqKyDang(); if (!K || !ky || !ids || !ids.length) return 0;
  const V = hqVbdDS(K, ky), set = new Set(ids.map(Number)), giu = [], bo = [];
  V.ds.forEach(d => (set.has(d.id) ? bo : giu).push(d)); if (!bo.length) return 0;
  if (!ky.xoa) ky.xoa = new Uint8Array(K.N); ky.vbdXoa = ky.vbdXoa || [];
  bo.forEach(d => { const cls0 = new Uint8Array(d.px.length);
    for (let q = 0; q < d.px.length; q++) { const i = d.px[q]; cls0[q] = ky.cls[i]; ky.cls[i] = 0; ky.xoa[i] = 1; }
    ky.vbdXoa.push({d, cls0, V}); if (typeof BCA !== "undefined") BCA.chon.delete(d.id); if (HQV.chon === d.id) HQV.chon = null; });
  V.ds = giu; hqXoaApDung(K, ky); hqDtKy(K, ky); hqVbdTong(K, ky, V);
  hqVeHet(); return bo.length;
}
function hqKhoiPhuc(chiSo) {                              // chiSo: vị trí trong ky.vbdXoa (null: tất cả) -> số vùng khôi phục
  const K = HQ.kq, ky = hqKyDang(); if (!K || !ky || !ky.vbdXoa || !ky.vbdXoa.length) return 0;
  const ds = chiSo ? chiSo.map(k => ky.vbdXoa[k]).filter(Boolean) : ky.vbdXoa.slice(), V = ky.vbd; let lai = false;
  ds.forEach(it => { const d = it.d, cung = V && it.V === V;
    for (let q = 0; q < d.px.length; q++) { const i = d.px[q]; ky.xoa[i] = 0; if (cung && !ky.cls[i]) ky.cls[i] = it.cls0[q]; }
    if (cung) V.ds.push(d); else lai = true; });
  ky.vbdXoa = ky.vbdXoa.filter(it => !ds.includes(it));
  if (!ky.xoa.some(x => x)) ky.xoa = null;
  if (lai) { hqPhanCap(K); if (typeof BCA !== "undefined") BCA.chon.clear(); HQV.chon = null; }   // đã phân cấp lại sau khi xoá: tính lại toàn bộ (đánh số lại)
  else { V.ds.sort((a, b) => a.id - b.id); hqXoaApDung(K, ky); hqDtKy(K, ky); hqVbdTong(K, ky, V); }
  hqVeHet(); return ds.length;
}

/* ---------------- tích theo điều kiện ---------------- */
const HQX_DK = [["nho", "diện tích nhỏ hơn (ha)"], ["r2", "R² trung bình nhỏ hơn"], ["giam", "mọi vùng giảm"], ["tang", "mọi vùng tăng"], ["nuoc", "nước ↔ đất chiếm trên (%)"],
  ["tg", "thời điểm không rõ (vùng đã tính)"], ["khung", "trong khung nhìn bản đồ"], ["trong", "tâm nằm trong vùng"], ["ngoai", "tâm nằm ngoài vùng"]];
function hqXoaLoc(V, dk, gt, vung) {                      // -> danh sách id thoả điều kiện
  let mp = null; if (dk === "trong" || dk === "ngoai") { try { const P = tgVung(vung); mp = P && P.mp; } catch (e) { mp = null; } if (!mp) return []; }
  const b = dk === "khung" ? map.getBounds() : null;
  return V.ds.filter(d => {
    if (dk === "nho") return d.ha < gt;
    if (dk === "r2") return isFinite(d.r2TB) && d.r2TB < gt;
    if (dk === "giam" || dk === "tang") return d.loai === dk;
    if (dk === "nuoc") return 100 * (d.nd + d.dn) > gt;
    if (dk === "tg") return d.tg !== undefined && (!d.tg || d.tg.kieu === "khong" || d.tg.kieu === "it");
    if (dk === "khung") return b.contains([d.lat, d.lon]);
    const trong = CORE.pip(d.lon, d.lat, mp); return dk === "trong" ? trong : !trong;
  }).map(d => d.id);
}
function hqXoaDem() { return typeof BCA !== "undefined" ? BCA.chon.size : 0; }
function hqXoaCapNhat() {                                 // nút xoá, kiểu viền theo các vùng đã tích
  const b = document.querySelector('#hqVbd [data-hx="xoa"]'); if (b) { const n = hqXoaDem(); b.textContent = "🗑 " + T("Xoá vùng đã tích ({n})", {n}); b.disabled = !n; }
  const chon = typeof BCA !== "undefined" ? BCA.chon : new Set();
  Object.entries(HQV.poly || {}).forEach(([k, ly]) => { const tich = chon.has(+k); ly.setStyle({dashArray: tich ? "6 4" : null, weight: tich ? 3 : (+k === HQV.chon ? 3 : 1.4), color: tich ? "#101828" : HQV.MAU[(ly.options.loaiVbd) || "giam"]}); });
}

/* ---------------- nối vào thẻ «Vùng biến động» ---------------- */
const _hqVbdVe335 = hqVbdVe;
hqVbdVe = function () {
  const r = _hqVbdVe335.apply(this, arguments), e = hq$("hqVbd"), K = HQ.kq, ky = hqKyDang(); if (!e || !K || !ky) return r;
  const hang = e.querySelector('[data-vbd="csv"]') && e.querySelector('[data-vbd="csv"]').parentElement;
  const op = (v, ds) => ds.map(([k, t]) => `<option value="${esc(k)}"${String(v) === String(k) ? " selected" : ""}>${esc(t)}</option>`).join("");
  const vs = typeof tgVungDS === "function" ? tgVungDS().filter(x => x[0] !== "nhin") : [];
  let h = `<div class="hq-x"><div class="row"><button type="button" data-hx="xoa"></button><span class="mu sm">${esc(T("Tích ô đầu dòng, Ctrl hoặc Shift + nhấp viền vùng trên bản đồ, hoặc tích theo điều kiện:"))}</span></div>
    <div class="row hq-x-dk"><select id="hqXDk">${op(HQX.dk, HQX_DK.map(([k, t]) => [k, T(t)]))}</select><input id="hqXGt" type="number" step="any" value="${esc(String(HQX.gt))}" style="width:70px">
      <select id="hqXVung">${op(HQX.vung, vs.map(x => [x[0], x[1]]))}</select><button type="button" data-hx="tich">${esc(T("Tích"))}</button><button type="button" data-hx="bo">${esc(T("Bỏ tích hết"))}</button></div>`;
  const X = ky.vbdXoa || [];
  if (X.length) { const ha = X.reduce((s, it) => s + it.d.ha, 0);
    h += `<div class="hq-x-rac">🗑 ${esc(T("Đã xoá {n} vùng ({ha} ha) khỏi kết quả kỳ này; điểm ảnh của chúng không được tính.", {n: X.length, ha: ha.toFixed(2)}))} <button type="button" data-hx="khoiphuc">${esc(T("Khôi phục tất cả"))}</button>
      <details><summary>${esc(T("Danh sách vùng đã xoá"))}</summary><table class="hq-vbd">` + X.map((it, k) => `<tr><td>#${it.d.id}</td><td><i class="hq-sw" style="background:${HQV.MAU[it.d.loai]}"></i>${esc(T(it.d.loai === "giam" ? "giảm" : "tăng"))}</td><td class="so">${it.d.ha.toFixed(2)} ${esc(T("ha"))}</td><td><code>${it.d.lat.toFixed(5)}, ${it.d.lon.toFixed(5)}</code></td><td><button type="button" data-hxk="${k}">${esc(T("Khôi phục"))}</button></td></tr>`).join("") + "</table></details></div>"; }
  h += "</div>";
  if (hang) hang.insertAdjacentHTML("afterend", h); else e.insertAdjacentHTML("afterbegin", h);
  const dkHien = () => { const dk = hq$("hqXDk").value; hq$("hqXGt").hidden = !["nho", "r2", "nuoc"].includes(dk); hq$("hqXVung").hidden = !(dk === "trong" || dk === "ngoai"); };
  hq$("hqXDk").onchange = () => { HQX.dk = hq$("hqXDk").value; HQX.gt = {nho: 0.5, r2: 0.3, nuoc: 50}[HQX.dk] != null ? {nho: 0.5, r2: 0.3, nuoc: 50}[HQX.dk] : HQX.gt; hq$("hqXGt").value = HQX.gt; dkHien(); };
  hq$("hqXGt").onchange = () => { const v = +hq$("hqXGt").value; if (isFinite(v)) HQX.gt = v; };
  hq$("hqXVung").onchange = () => { HQX.vung = hq$("hqXVung").value; };
  if (!HQX.vung && vs.length) HQX.vung = vs[0][0]; dkHien();
  e.querySelectorAll("[data-hx]").forEach(b => { b.onclick = () => { const k = b.dataset.hx;
    if (k === "xoa") { const ids = [...BCA.chon]; const n = hqXoaVung(ids); if (n) msg(T("đã xoá {n} vùng khỏi kết quả (khôi phục được)", {n}), "ok", 3500); }
    else if (k === "tich") { HQX.gt = +hq$("hqXGt").value; HQX.vung = hq$("hqXVung").value; const ids = hqXoaLoc(hqVbdDS(K, ky), HQX.dk, HQX.gt, HQX.vung);
      ids.forEach(id => BCA.chon.add(id)); hqVbdVe(); msg(T("đã tích {n} vùng", {n: ids.length}), "ok", 2500); }
    else if (k === "bo") { BCA.chon.clear(); hqVbdVe(); }
    else if (k === "khoiphuc") { const n = hqKhoiPhuc(null); if (n) msg(T("đã khôi phục {n} vùng", {n}), "ok", 3000); } }; });
  e.querySelectorAll("[data-hxk]").forEach(b => { b.onclick = () => { hqKhoiPhuc([+b.dataset.hxk]); }; });
  if (!e.dataset.hx335) { e.dataset.hx335 = "1"; e.addEventListener("change", ev => { if (ev.target.closest("[data-bc], #hqBcAll")) setTimeout(hqXoaCapNhat, 0); }); }
  hqXoaCapNhat();
  return r;
};
const _hqVbdLop335 = hqVbdLop;
hqVbdLop = function () {                                  // Ctrl/Shift/⌘ + nhấp viền: tích hoặc bỏ tích vùng
  const r = _hqVbdLop335.apply(this, arguments), K = HQ.kq, ky = hqKyDang(); if (!K || !ky || !HQV.poly) return r;
  const ds = new Map(hqVbdDS(K, ky).ds.map(d => [d.id, d]));
  Object.entries(HQV.poly).forEach(([k, ly]) => { const id = +k, d = ds.get(id); if (!d) return; ly.options.loaiVbd = d.loai;
    ly.off("click"); ly.on("click", ev => { const oe = ev.originalEvent; if (oe) L.DomEvent.stop(oe);
      if (oe && (oe.ctrlKey || oe.shiftKey || oe.metaKey)) { if (BCA.chon.has(id)) BCA.chon.delete(id); else BCA.chon.add(id);
        const c = document.querySelector(`#hqVbd [data-bc="${id}"]`); if (c) c.checked = BCA.chon.has(id); if (typeof bcaDem === "function") bcaDem(); hqXoaCapNhat(); }
      else hqVbdChon(id, false); }); });
  hqXoaCapNhat();
  return r;
};
const _hqVbdCT335 = hqVbdCT;
hqVbdCT = function (id) {
  const r = _hqVbdCT335.apply(this, arguments), e = hq$("hqVbdCT"); if (!e) return r;
  const hang = e.querySelector("[data-vct]") && e.querySelector("[data-vct]").parentElement;
  if (hang && !hang.querySelector("[data-vctxoa]")) { hang.insertAdjacentHTML("beforeend", `<button type="button" data-vctxoa>🗑 ${esc(T("Xoá vùng này"))}</button>`);
    hang.querySelector("[data-vctxoa]").onclick = () => { if (hqXoaVung([id])) msg(T("đã xoá vùng #{k} khỏi kết quả (khôi phục được)", {k: id}), "ok", 3500); }; }
  return r;
};

/* ---------------- bản đồ, chú giải, giá trị tại điểm, nhận định ---------------- */
const HQX_MAU = "#98a2b3";
const _hqCanvas335 = hqCanvas;
hqCanvas = function (K, ky, mode) {                       // chỗ đã xoá: tô xám ở chế độ cấp biến động
  const c = _hqCanvas335.apply(this, arguments); if (!c || mode !== "lop" || !ky.xoa || !(ky.dtXoa > 0)) return c;
  const ctx = c.getContext && c.getContext("2d"); if (!ctx || !ctx.getImageData) return c;
  const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data, m = v28Rgb(HQX_MAU);
  for (let i = 0; i < K.N; i++) if (ky.xoa[i] && !ky.cls[i]) { d[i * 4] = m[0]; d[i * 4 + 1] = m[1]; d[i * 4 + 2] = m[2]; d[i * 4 + 3] = 170; }
  ctx.putImageData(img, 0, 0); return c;
};
const _hqCGMuc335 = hqCGMuc;
hqCGMuc = function (K, ky, mode) {
  const ds = _hqCGMuc335.apply(this, arguments);
  if (mode === "lop" && ky.xoa && ky.dtXoa > 0) ds.push({mau: HQX_MAU, ten: T("vùng đã xoá (không tính)"), kieu: "o", dt: ky.dtXoa});
  return ds;
};
const _xbDS335 = xbDS;
xbDS = function () {                                     // chú giải bản đồ in: thêm ô «vùng đã xoá» thì đếm thêm một mục
  const ds = _xbDS335.apply(this, arguments), K = HQ.kq, e = ds.find(q => q.k === "hq"); if (!e || !K) return ds;
  const cg0 = e.cg;
  e.cg = s => { const gr = cg0(s), [m, k] = String(s.md || e.md0).split("|"), ky = K.ky.find(q => q.k === k) || K.ky[0];
    if (m === "lop" && ky.xoa && ky.dtXoa > 0) { const coNuoc = !!(ky.nuoc && ky.boNuoc && ky.dtNuoc > 0), kx = coNuoc ? 6 : 5;
      gr.dem = (E, mp) => xbDem(K.g, i => (ky.cls[i] ? ky.cls[i] - 1 : coNuoc && ky.nuoc[i] === 1 && (!K.vung || K.vung[i]) ? 5 : ky.xoa[i] ? kx : undefined), kx + 1, E, mp); }
    return gr; };
  return ds;
};
const _hqTaiDiem335 = hqTaiDiem;
hqTaiDiem = function (ll) {
  const r = _hqTaiDiem335.apply(this, arguments), K = HQ.kq, ky = hqKyDang(); if (r || !K || !ky || !ky.xoa) return r;
  const i = hqDiemPix(K, ll); return i >= 0 && ky.xoa[i] ? [`📈 ${K.cs.ten} ${hqKyTen(ky)}`, T("vùng đã xoá khỏi kết quả (không tính)")] : r;
};
const _hqTom335 = hqTom;
hqTom = function () {
  _hqTom335.apply(this, arguments); const K = HQ.kq, ky = hqKyDang(), e = hq$("hqTom"); if (!K || !ky || !e || !ky.vbdXoa || !ky.vbdXoa.length) return;
  e.insertAdjacentHTML("beforeend", `<p class="mu">${esc(T("Đã xoá thủ công {n} vùng ({ha} ha) khỏi kết quả kỳ {k}; các số liệu trên đã không tính chúng. Khôi phục ở thẻ «Vùng biến động».",
    {n: ky.vbdXoa.length, ha: (ky.dtXoa || 0).toFixed(2), k: hqKyTen(ky)}))}</p>`);
};
(function hqTao335() {
  const st = document.createElement("style");
  st.textContent = `#hqP .hq-x{margin:5px 0;padding:5px 7px;border:1px solid #e4e7ec;border-radius:6px;background:#fcfcfd}#hqP .hq-x .row{flex-wrap:wrap;gap:4px;align-items:center}
    #hqP .hq-x-rac{margin-top:5px;padding:4px 6px;background:#f2f4f7;border-radius:5px;font-size:12px}#hqP .hq-x button[data-hx="xoa"]:not(:disabled){color:#b42318;border-color:#fda29b}`;
  document.head.appendChild(st);
})();
const _hqVbdChon335 = hqVbdChon;
hqVbdChon = function () { const r = _hqVbdChon335.apply(this, arguments); hqXoaCapNhat(); return r; };
