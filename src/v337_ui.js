/* =============================== BẢN 3.37: LÚN ĐẤT (InSAR) TỪ EMBEDDING InFORM =============================== */
/* Dữ liệu do notebook InFORM_Lab_v2 (mục 6, hàm ở colab/HF_INFORM_cell.py) đẩy lên Hugging Face, khai báo ở MAN.inform và các lớp nhóm
   "inform" trong MAN.layers (tốc độ gần thẳng đứng, tốc độ theo phương nhìn từng quỹ đạo, cụm hành vi, ảnh màu 3 thành phần chính):
   - các lớp này tính chung cho cả thời kỳ 2019–2023 (ca_ky), nên hiện ở mọi năm đang chọn;
   - bảng «Lún đất»: bật tắt lớp, đọc giá trị tại điểm bấm trên bản đồ, và tìm nơi có hành vi biến dạng giống điểm đó: cos giữa 16 thành
     phần chính của embedding 128 chiều (COG 16 kênh uint8, giải bằng ti_le), trong phạm vi chọn; xuất GeoTIFF độ tương đồng.
   Tốc độ là ước lượng gián tiếp từ embedding, chưa kiểm chứng bằng thuỷ chuẩn hay GNSS: bảng luôn ghi rõ. */
const _layerYear337 = layerYear;
layerYear = function (L0, y) { return L0 && L0.ca_ky ? -1 : _layerYear337(L0, y); };
const IF = {o: Object.assign({sp: "", vung: "nhin", ng: 0.8, op: 0.85, thu: false}, ls("laymau_hp_if_v1") || {}), chon: false, d: null, kq: null, lop: null, dau: null, tok: 0};
const if$ = id => document.getElementById(id);
function ifCo() { return MAN && MAN.inform && (MAN.inform.sp || []).length ? MAN.inform : null; }
function ifLuu() { ls("laymau_hp_if_v1", IF.o); }
function ifSP() { const I = ifCo(); if (!I) return null; return I.sp.find(s => s.id === IF.o.sp) || I.sp[0]; }
function ifTT(s) { const e = if$("ifTT"); if (e) e.textContent = s || ""; }
function ifLopDS() { return MAN ? MAN.layers.filter(l => l.nhom === "inform") : []; }
function ifGiai(px, tl) {                                 // 16 mã uint8 -> vectơ; null nếu trống
  const v = new Float64Array(tl.length); let co = false;
  for (let i = 0; i < tl.length; i++) { if (px[i]) co = true; v[i] = px[i] ? (px[i] - 128) / 127 * tl[i] : 0; }
  return co ? v : null;
}
function ifCos(data, n, N, v, tl) {                       // độ tương đồng cos của từng ô với v (NaN: không có dữ liệu)
  const out = new Float32Array(N), nv = Math.hypot(...v) || 1, k = tl.map(t => t / 127);
  for (let i = 0; i < N; i++) { const j = i * n; if (!data[j]) { out[i] = NaN; continue; }
    let s = 0, q = 0; for (let b = 0; b < n; b++) { const x = (data[j + b] - 128) * k[b]; s += x * v[b]; q += x * x; } out[i] = q ? s / Math.sqrt(q) / nv : NaN; }
  return out;
}
async function ifGan(ll, u, res) {                          // 3.37.1: ô có dữ liệu gần điểm bấm nhất, trong khoảng 3 ô (ô InSAR thưa, bấm trúng một ô 84 m rất khó)
  const m = CORE.to3857(ll.lng, ll.lat), k = 3, cx = (Math.floor(m[0] / res) + .5) * res, cy = (Math.floor(m[1] / res) + .5) * res, h = (k + .5) * res, w = 2 * k + 1;
  const r = await readBox(u, [cx - h, cy - h, cx + h, cy + h], w, w, true).catch(() => null); if (!r) return null; let bi = null, bd = 1e9;
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { if (!r.data[(j * w + i) * r.n]) continue; const d = Math.hypot(i - k, j - k); if (d < bd) { bd = d; bi = [cx + (i - k) * res, cy - (j - k) * res]; } }
  if (!bi) return null; const l = CORE.m2ll(bi[0], bi[1]); return {lng: l[0], lat: l[1], m: Math.round(bd * res * Math.cos(ll.lat * Math.PI / 180))};
}
async function ifDiem(ll0) {                               // đọc mọi lớp InFORM và vectơ 16 thành phần tại điểm
  const I = ifCo(); if (!I) return null; const tok = ++IF.tok, S = ifSP(); ifTT(T("đang đọc tại điểm…"));
  const gan = await ifGan(ll0, CORE.dataUrl(CFG, I.pc16.replace("{sp}", S.id)), I.o_luoi_m); if (tok !== IF.tok) return null; const ll = gan && gan.m ? gan : ll0, p = CORE.newPoint("⌖", ll.lng, ll.lat, {bo: ""});
  const doc = async u => { try { return await pxAt(CORE.dataUrl(CFG, u), p); } catch (e) { return null; } };
  const [px, ...gt] = await Promise.all([doc(I.pc16.replace("{sp}", S.id)), ...ifLopDS().filter(l => l.kieu !== "rgb").map(async l => [l, await doc(l.duong_dan)])]);
  if (tok !== IF.tok) return null;
  IF.d = {lat: ll.lat, lng: ll.lng, sp: S.id, xa: gan ? gan.m : 0, v: px ? ifGiai(px, I.ti_le) : null, gt}; ifXoaKQ(); ifDau(); ifTT(IF.d.v ? "" : T("chỗ này không có điểm đo InSAR (mặt nước, ruộng, cây cối thường không có)")); ifVeDiem(); return IF.d;
}
function ifDau() { if (IF.dau) { map.removeLayer(IF.dau); IF.dau = null; }
  if (IF.d) IF.dau = L.circleMarker([IF.d.lat, IF.d.lng], {radius: 7, color: "#fff", weight: 2, fillColor: "#c93f0a", fillOpacity: 1, interactive: false, pmIgnore: true}).addTo(map); }
function ifXoaKQ() { if (IF.lop) { map.removeLayer(IF.lop); IF.lop = null; } IF.kq = null; const e = if$("ifKQ"); if (e) e.innerHTML = ""; }
async function ifTim() {
  const I = ifCo(), d = IF.d; if (!I || !d || !d.v) return null; const tok = ++IF.tok, V = tgVung(IF.o.vung), S = I.sp.find(s => s.id === d.sp); ifTT(T("đang tìm nơi tương tự…"));
  try {
    const g = CORE.gridFor(V.bb, 800, {x0: 0, y1: 0, res0: I.o_luoi_m}), r = await readBox(CORE.dataUrl(CFG, I.pc16.replace("{sp}", S.id)), g.bb, g.w, g.h, true); if (tok !== IF.tok) return null;
    if (!r) { ifXoaKQ(); ifTT(T("phạm vi này nằm ngoài vùng có dữ liệu InFORM")); return null; }
    const c = ifCos(r.data, r.n, g.w * g.h, d.v, I.ti_le), mn = V.mp && V.mp.length ? CORE.rasterizeRings(CORE.polysToPixRings(g, V.mp), g.w, g.h) : null; if (mn) for (let i = 0; i < c.length; i++) if (!mn[i]) c[i] = NaN;
    let u = null; const Lu = MAN.layers.find(l => l.id === I.lop_u); if (Lu) { const q = await readBox(CORE.dataUrl(CFG, Lu.duong_dan), g.bb, g.w, g.h, true).catch(() => null); if (tok !== IF.tok) return null;
      if (q) u = Float32Array.from(q.data, b => (b ? Lu.keo_gian[0] + (b - 1) / 254 * (Lu.keo_gian[1] - Lu.keo_gian[0]) : NaN)); }
    ifXoaKQ(); IF.kq = {g, c, u, ten: V.ten}; ifTT(""); ifVeKQ(); return IF.kq;
  } catch (e) { if (tok === IF.tok) ifTT(T("không đọc được: ") + (e.message || e)); return null; }
}
function ifThongKe(K, ng) {                               // diện tích các ô có cos ≥ ng, tỉ lệ, trung vị tốc độ ở đó và ở cả phạm vi
  const ra = CORE.rowArea(K.g), a = [], b = []; let ha = 0, tong = 0;
  for (let j = 0; j < K.g.h; j++) for (let x = 0; x < K.g.w; x++) { const i = j * K.g.w + x, c = K.c[i]; if (c !== c) continue; tong += ra[j] / 1e4; const u = K.u ? K.u[i] : NaN; if (u === u) b.push(u); if (c >= ng) { ha += ra[j] / 1e4; if (u === u) a.push(u); } }
  const tv = q => { if (!q.length) return null; q.sort((m, n) => m - n); return q[q.length >> 1]; }; return {ha, tong, u: tv(a), uTong: tv(b)};
}
function ifVeKQ() {
  const K = IF.kq, e = if$("ifKQ"); if (!K || !e) return; if (IF.lop) { map.removeLayer(IF.lop); IF.lop = null; }
  const g = K.g, cv = document.createElement("canvas"), lt = CORE.lut("viridis"), ng = IF.o.ng; cv.width = g.w; cv.height = g.h; const ctx = cv.getContext("2d"), im = ctx.createImageData(g.w, g.h);
  for (let i = 0, j = 0; i < K.c.length; i++, j += 4) { const c = K.c[i]; if (!(c >= ng)) continue; const m = lt[1 + Math.round(254 * Math.min(1, (c - ng) / Math.max(1e-6, 1 - ng)))]; im.data[j] = m[0]; im.data[j + 1] = m[1]; im.data[j + 2] = m[2]; im.data[j + 3] = 255; }
  ctx.putImageData(im, 0, 0); const a = CORE.m2ll(g.bb[0], g.bb[1]), b = CORE.m2ll(g.bb[2], g.bb[3]);
  IF.lop = L.imageOverlay(cv.toDataURL(), [[a[1], a[0]], [b[1], b[0]]], {opacity: IF.o.op, interactive: false, pmIgnore: true, zIndex: 464}).addTo(map);
  const el = IF.lop.getElement && IF.lop.getElement(); if (el) el.style.imageRendering = "pixelated";
  const s = ifThongKe(K, ng), so = v => (v == null ? "–" : (v > 0 ? "+" : "") + v.toFixed(1));
  e.innerHTML = `<div>${esc(T("{a} ha giống điểm đã chọn ({p} % diện tích có dữ liệu trong {v})", {a: Math.round(s.ha).toLocaleString("vi"), p: s.tong ? (100 * s.ha / s.tong).toFixed(1) : "0", v: K.ten}))}</div>
    <div>${esc(T("Tốc độ gần thẳng đứng, trung vị: nơi giống {a}, cả phạm vi {b} mm/năm", {a: so(s.u), b: so(s.uTong)}))}</div>
    <div class="leg"><span>${esc(T("giống"))} ${ng.toFixed(2)}</span><i class="ramp" style="background:linear-gradient(90deg,${CORE.CMAP.viridis.map(q => `rgb(${q})`).join()})"></i><span>1</span></div>
    <button type="button" id="ifTif">GeoTIFF</button> <button type="button" id="ifXoa">${esc(T("xoá kết quả"))}</button>`;
  if$("ifTif").onclick = () => v28TifSo(`inform_tuong_dong_${IF.d.sp}_${IF.d.lat.toFixed(4)}_${IF.d.lng.toFixed(4)}`, g, [K.c]); if$("ifXoa").onclick = ifXoaKQ;
}
function ifVeDiem() {
  const e = if$("ifD"), d = IF.d; if (!e) return; const b = if$("ifTimB"); if (b) b.disabled = !(d && d.v); if (!d) { e.innerHTML = ""; return; }
  e.innerHTML = `<div class="mu sm">${d.lat.toFixed(5)}, ${d.lng.toFixed(5)}${d.xa ? `<br>${esc(T("ô có dữ liệu gần nhất, cách chỗ bấm khoảng {m} m", {m: d.xa}))}` : ""}</div><table>` + d.gt.map(([l, v]) => `<tr><td>${esc(lname(l))}</td><td>${!v || !v[0] ? `<span class="mu">${esc(T("không có dữ liệu"))}</span>` : l.kieu === "lop" ? `<span class="sw" style="background:${l.bang_mau[v[0]]}"></span> ${esc(T(l.ten_lop[v[0]]))}` : xamGT(l, v[0]).replace(/ <span.*$/, "")}</td></tr>`).join("") + "</table>";
}
function ifVe() {
  const P = if$("ifP"), I = ifCo(), o = IF.o; if (!P) return; const S = ifSP(), op = (v, ds) => ds.map(([k, t]) => `<option value="${esc(k)}"${v === k ? " selected" : ""}>${esc(t)}</option>`).join(""), vs = tgVungDS(), nh = (gp, t) => { const q = vs.filter(x => x[2] === gp); return q.length ? `<optgroup label="${esc(t)}">${op(o.vung, q)}</optgroup>` : ""; };
  P.innerHTML = `<div class="vg-dau"><b>${esc(T("Lún đất (InSAR, InFORM)"))}</b><span style="margin-left:auto"></span><button id="ifThu" type="button" title="${esc(T("thu gọn / mở rộng bảng"))}">${o.thu ? "+" : "–"}</button><button id="ifDong" type="button" title="${esc(T("đóng"))}">×</button><span class="mu" id="ifTT"></span></div>
    <div id="ifBody"${o.thu ? " hidden" : ""}>` + (!I ? `<div class="mu">${esc(T("Bộ dữ liệu chưa có dữ liệu InFORM. Chạy mục 6 của notebook InFORM_Lab_v2 trên Colab rồi nạp lại trang."))}</div>` :
    `<div class="if-cb">${esc(T("Tốc độ được đọc gián tiếp từ embedding InFORM, chưa kiểm chứng bằng thuỷ chuẩn hay GNSS. Nên so nơi này với nơi khác, chưa nên dùng con số tuyệt đối."))}</div>
    <div class="if-l">${ifLopDS().map(l => `<label><input type="checkbox" data-ifl="${esc(l.id)}"${OVL[l.id] && OVL[l.id].on ? " checked" : ""}> ${esc(lname(l))}</label>`).join("")}</div>
    <div class="row"><button type="button" id="ifChon" class="${IF.chon ? "on" : ""}">${esc(T(IF.chon ? "đang chờ bấm lên bản đồ…" : "Xem tại một điểm"))}</button></div><div id="ifD"></div>
    <details open><summary>${esc(T("Tìm nơi có hành vi biến dạng giống điểm này"))}</summary><div class="if-o"><span>${esc(T("Quỹ đạo"))}</span><select id="ifSp">${op(S.id, I.sp.map(s => [s.id, `${s.ten}, ${s.tu.slice(0, 7)} – ${s.den.slice(0, 7)}`]))}</select>
      <span>${esc(T("Phạm vi"))}</span><select id="ifVung">${nh("v", T("Vùng"))}${nh("x", T("Xã, phường"))}</select>
      <span>${esc(T("Giống từ"))}</span><span><input id="ifNg" type="range" min="0" max="0.98" step="0.02" value="${o.ng}"> <b id="ifNgT">${o.ng.toFixed(2)}</b></span></div>
      <button type="button" id="ifTimB">${esc(T("Tìm nơi tương tự"))}</button><div id="ifKQ"></div></details>`) + "</div>";
  if$("ifDong").onclick = () => ifMo(false); if$("ifThu").onclick = () => { o.thu = !o.thu; ifLuu(); ifVe(); }; if (!I) return;
  P.querySelectorAll("[data-ifl]").forEach(c => { c.onchange = () => { const v = OVL[c.dataset.ifl]; if (!v) return; v.on = c.checked; savePref(); buildOverlays(); }; });
  if$("ifChon").onclick = () => { IF.chon = !IF.chon; ifVe(); };
  if$("ifSp").onchange = e => { o.sp = e.target.value; ifLuu(); if (IF.d) ifDiem({lat: IF.d.lat, lng: IF.d.lng}); };
  if$("ifVung").onchange = e => { o.vung = e.target.value; ifLuu(); };
  if$("ifNg").oninput = e => { o.ng = +e.target.value; if$("ifNgT").textContent = o.ng.toFixed(2); ifLuu(); if (IF.kq) ifVeKQ(); };
  if$("ifTimB").onclick = () => ifTim(); ifVeDiem(); if (IF.kq) ifVeKQ();
}
function ifMo(on) {
  const P = if$("ifP"); if (!P) return; P.hidden = on === false ? true : on === true ? false : !P.hidden; const b = if$("bIF"); if (b) b.classList.toggle("on", !P.hidden);
  if (P.hidden) { IF.chon = false; IF.tok++; ifXoaKQ(); if (IF.dau) { map.removeLayer(IF.dau); IF.dau = null; } return; } ifVe(); ifDau();
}
map.on("click", e => { if (!IF.chon || addMode || BO_VE) return; ifDiem(e.latlng).catch(() => {}); });
function ifNhanNut() { const b = if$("bIF"); if (!b) return; b.querySelector("span").textContent = T("Lún đất"); b.title = T("Lún đất từ InSAR (embedding InFORM): tốc độ, cụm hành vi, tìm nơi biến dạng giống nhau"); }
(function ifTao() {
  const st = document.createElement("style");
  st.textContent = `#ifP{width:400px}#ifP .vg-dau{flex-wrap:wrap}#ifTT{order:9;flex:1 0 100%;font-size:11px}#ifTT:empty{display:none}#ifP .if-cb{background:#fff4ed;border:1px solid #f9dbaf;border-radius:6px;padding:5px 7px;font-size:11.5px;margin:5px 0}
    #ifP .if-l label{display:block;font-size:12px;padding:2px 0}#ifP .if-o{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 8px;align-items:center;margin:6px 0;font-size:12px}#ifP .if-o select{max-width:100%}
    #ifP button.on{background:var(--ac);color:#fff}#ifKQ{font-size:12px;margin-top:5px}#ifKQ .leg{display:flex;gap:6px;align-items:center;margin:4px 0}#ifKQ i.ramp{width:120px;height:10px;border-radius:2px}`;
  document.head.appendChild(st);
  (document.getElementById("map") || document.body).insertAdjacentHTML("beforeend", `<div id="ifP" class="pn27" hidden data-noi18n></div>`);
  const P = if$("ifP"); if (typeof L.DomEvent !== "undefined") { L.DomEvent.disableClickPropagation(P); L.DomEvent.disableScrollPropagation(P); }
  const gs = document.getElementById("bNB") || document.getElementById("bGS");
  if (gs && !if$("bIF")) gs.insertAdjacentHTML("afterend", `<button id="bIF" type="button" data-noi18n><svg class="ic" aria-hidden="true"><use href="#ic-lun"/></svg><span></span></button>`);
  const b = if$("bIF"); if (b) { b.onclick = () => ifMo(); ifNhanNut(); }
})();
const _buildOverlays337 = buildOverlays;
buildOverlays = function () { const r = _buildOverlays337.apply(this, arguments); if (if$("ifP") && !if$("ifP").hidden) ifVe(); return r; };
const _refresh337 = refreshOverlays;                        // 3.37.1: lớp InSAR nằm trên ảnh nền Sentinel-2, DEM và các lớp khác, nếu không sẽ bị che
refreshOverlays = function () { const r = _refresh337.apply(this, arguments); ifLopDS().forEach((l, i) => { const o = OVL[l.id]; if (o && o.layer && o.layer.setZIndex) o.layer.setZIndex(20 - i); }); return r; };
const _setLang337 = setLang;
setLang = function (l) { _setLang337(l); ifNhanNut(); if (if$("ifP") && !if$("ifP").hidden) ifVe(); };
