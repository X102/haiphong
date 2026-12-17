/* =============================== BẢN 3.36.1: VÙNG BIẾN ĐỘNG BẤM ĐƯỢC Ở MỌI CHỖ; BẰNG CHỨNG ẢNH TẠI ĐIỂM =============================== */
/* Báo lỗi 17/12/2026: sau hồi quy NDVI, có chỗ đỏ đậm trên bản đồ mà bấm vào không thấy gì, trong khi chỗ khác thì có viền vùng.
   Nguyên nhân: viền chỉ vẽ cho 200 vùng đầu bảng theo thứ tự đang xếp (anh xếp theo diện tích tăng dần, 1460 vùng, nên viền chỉ có ở
   các vùng 0,08 ha), và viền không tô nền nên chỉ bấm trúng đường viền mới chọn được vùng. Ở đây:
   1) viền vẽ cho mọi vùng nằm trong khung nhìn (vùng lớn trước, tối đa HQV_TOI_DA viền), vẽ lại khi kéo, phóng bản đồ; vùng đang
      chọn và các vùng đã tích luôn có viền;
   2) bấm vào bất kỳ điểm ảnh nào thuộc một vùng (thẻ «Vùng biến động» đang mở) là chọn vùng đó, kể cả khi chưa có viền: tra theo
      bảng điểm ảnh → số vùng; Ctrl, Shift, ⌘ + bấm thì tích hoặc bỏ tích như với viền (bản 3.35);
   3) thẻ «Tại điểm»: bấm lên bản đồ là xem chuỗi tại chỗ đó (không cần bấm nút trước); dưới kết quả có nút bằng chứng ảnh tại điểm
      (ô lưới chứa điểm, mốc trước – sau theo chuỗi của ô) và, nếu điểm thuộc một vùng, nút xem vùng và bằng chứng ảnh của vùng. */
const HQV_TOI_DA = 1500;
function hqVbdLopDS(K, ky) {                              // các vùng cần vẽ viền: trong khung nhìn (nới 25 %), vùng lớn trước
  const V = hqVbdDS(K, ky), b = map.getBounds().pad(0.25), w = b.getWest(), e = b.getEast(), s = b.getSouth(), n = b.getNorth();
  const luon = new Set([HQV.chon].concat(typeof BCA !== "undefined" ? [...BCA.chon] : []).filter(Boolean)), co = [], them = [];
  for (const d of V.ds) { const q = d.bbLL;
    if (luon.has(d.id)) them.push(d); else if (q[2] >= w && q[0] <= e && q[3] >= s && q[1] <= n) co.push(d); }
  HQV.trongKhung = co.length + them.length;
  if (co.length > HQV_TOI_DA) { co.sort((a, z) => z.ha - a.ha); co.length = HQV_TOI_DA; }
  HQV.daVe = co.length + them.length;
  return them.concat(co);
}
function hqVbdIdx(K, ky) {                                // điểm ảnh → số vùng (0: không thuộc vùng nào); dựng lại khi danh sách vùng đổi
  const V = hqVbdDS(K, ky), I = HQV.idx;
  if (I && I.V === V && I.ky === ky && I.n === V.ds.length) return I.a;
  const a = new Int32Array(K.N);
  V.ds.forEach(d => { const px = d.px; for (let q = 0; q < px.length; q++) a[px[q]] = d.id; });
  HQV.idx = {V, ky, n: V.ds.length, a}; return a;
}
function hqVbdVienTT() {                                  // dòng ghi số viền đã vẽ khi có quá nhiều vùng trong khung nhìn
  const el = document.getElementById("hqVbdVienTT"); if (!el) return;
  el.textContent = HQV.vien !== false && HQV.trongKhung > HQV.daVe
    ? T("đang vẽ viền {a}/{b} vùng trong khung nhìn (vùng lớn trước); phóng to để thấy hết, bấm vào chỗ có màu vẫn chọn được vùng", {a: HQV.daVe, b: HQV.trongKhung}) : "";
}
const _hqVbdLop3361 = hqVbdLop;
hqVbdLop = function () { const r = _hqVbdLop3361.apply(this, arguments); hqVbdVienTT(); return r; };
const _hqVbdVe3361 = hqVbdVe;
hqVbdVe = function () {
  const r = _hqVbdVe3361.apply(this, arguments), e = hq$("hqVbd"), v = e && e.querySelector("#hqVbdVien");
  if (v && !document.getElementById("hqVbdVienTT")) v.parentElement.insertAdjacentHTML("afterend", `<span class="mu sm" id="hqVbdVienTT"></span>`);
  hqVbdVienTT();
  return r;
};
function hqVbdDen(id) {                                   // vùng vừa chọn từ bản đồ: chắc chắn có viền, cuộn tới dòng (hoặc khung chi tiết)
  if (!HQV.poly[id]) hqVbdLop();
  const tr = document.querySelector(`#hqVbd tr[data-vid="${id}"]`), ct = hq$("hqVbdCT"), dich = tr || ct;
  if (dich && dich.scrollIntoView) dich.scrollIntoView({block: "nearest"});
}
map.on("moveend", () => {                                 // kéo, phóng bản đồ: vẽ lại viền theo khung nhìn mới
  if (!HQ.kq || HQ.tab !== "vbd" || !hq$("hqP") || hq$("hqP").hidden || HQV.vien === false) return;
  clearTimeout(HQV.tVe); HQV.tVe = setTimeout(() => { if (HQ.tab === "vbd") hqVbdLop(); }, 150);
});
function hqBanDoBam(ev) {                                // bấm lên bản đồ: chọn vùng chứa điểm ảnh (thẻ «Vùng biến động») hoặc xem chuỗi (thẻ «Tại điểm»)
  const K = HQ.kq, ky = K && hqKyDang(), P = hq$("hqP"); if (!K || !ky || !P || P.hidden || document.getElementById("hqChonP")) return;
  const i = hqDiemPix(K, ev.latlng); if (i < 0) return;
  if (HQ.tab === "diem") { hqDiemChay(ev.latlng); return; }
  if (HQ.tab !== "vbd") return;
  const id = hqVbdIdx(K, ky)[i]; if (!id) return;
  const oe = ev.originalEvent;
  if (oe && (oe.ctrlKey || oe.shiftKey || oe.metaKey) && typeof BCA !== "undefined") {
    if (BCA.chon.has(id)) BCA.chon.delete(id); else BCA.chon.add(id);
    const c = document.querySelector(`#hqVbd [data-bc="${id}"]`); if (c) c.checked = BCA.chon.has(id);
    if (typeof bcaDem === "function") bcaDem();
    if (!HQV.poly[id]) hqVbdLop(); if (typeof hqXoaCapNhat === "function") hqXoaCapNhat();
    return;
  }
  hqVbdChon(id, false); hqVbdDen(id);
}
map.on("click", hqBanDoBam);

/* ---------------- thẻ «Tại điểm»: bằng chứng ảnh ---------------- */
function hqDiemGia(K, ky, D) {                            // vùng giả là ô lưới chứa điểm, dùng chung công cụ bằng chứng ảnh của vùng
  const g = K.g, i = D.i, x = i % g.w, y = (i - x) / g.w, k = ky.cls[i];
  const loai = k === 1 || k === 2 ? "giam" : k === 4 || k === 5 ? "tang" : (ky.R.a[i] < 0 ? "giam" : "tang");
  const c = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x, y]].map(p => CORE.pixToLL(g, p[0], p[1]));
  const lo = c.map(q => q[0]), la = c.map(q => q[1]), ha = CORE.rowArea(g)[y] / 1e4;
  return {id: 0, diem: true, loai, ha, haManh: k === 1 || k === 5 ? ha : 0, n: 1, lat: D.ll.lat, lon: D.ll.lng, latD: D.ll.lat, lonD: D.ll.lng,
          bbLL: [Math.min(...lo), Math.min(...la), Math.max(...lo), Math.max(...la)], bbPx: [x, y, x + 1, y + 1], px: Int32Array.of(i), poly: [[c]],
          aTB: ky.R.a[i], r2TB: ky.R.r2[i], nd: 0, dn: 0, xa: ""};
}
const _hqVeDiem3361 = hqVeDiem;
hqVeDiem = function () {
  const r = _hqVeDiem3361.apply(this, arguments), K = HQ.kq, D = HQ.diem, ky = K && hqKyDang(), e = hq$("hqDiem"); if (!K || !D || !ky || !e) return r;
  const id = hqVbdIdx(K, ky)[D.i] || 0;
  let h = `<div class="row hq-dbc">`;
  if (id) h += `<span class="sm">${esc(T("Điểm thuộc vùng biến động #{k}", {k: id}))}</span><button type="button" data-dvung>${esc(T("Xem vùng"))}</button>` +
    `<button type="button" data-dbcv>🖼 ${esc(T("Bằng chứng ảnh của vùng"))}</button>`;
  h += `<button type="button" data-dbc title="${esc(T("ảnh vệ tinh trước – sau tại ô lưới chứa điểm; mốc ảnh theo thời điểm thay đổi của ô"))}">🖼 ${esc(T("Bằng chứng ảnh tại điểm"))}</button></div>`;
  e.insertAdjacentHTML("beforeend", h);
  const q = s => e.querySelector(s);
  if (q("[data-dvung]")) q("[data-dvung]").onclick = () => { hqTab("vbd"); hqVbdChon(id, true); hqVbdDen(id); };
  if (q("[data-dbcv]")) q("[data-dbcv]").onclick = () => bcaMo([id]);
  q("[data-dbc]").onclick = () => bcaMo(null, hqDiemGia(K, ky, D));
  return r;
};
(function () {
  const st = document.createElement("style");
  st.textContent = `#hqP .hq-dbc{margin-top:6px;gap:6px;flex-wrap:wrap;align-items:center}#hqVbdVienTT{display:block;margin-top:2px}`;
  document.head.appendChild(st);
})();
