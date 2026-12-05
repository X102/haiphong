/* =============================== BẢN 3.34: NHIỆT VÀ NƯỚC VEN BIỂN; CHỈ SỐ CHẤT LƯỢNG NƯỚC MỚI =============================== */
/* ① Công cụ «Nhiệt và nước ven biển» (nút cạnh Giám sát): đọc từng cảnh Landsat 4–9 (băng nhiệt ST, phản xạ, băng 443 nm của OLI) trên
     phạm vi đã chọn (có thể thêm vùng đệm), dò dòng nước thải ấm và nước ngầm thoát ra biển, đánh giá chất lượng nước từng cảnh và nhiều năm.
     Thuật toán ở nh_core.js (NHC): nền nhiệt bền theo ô có lặp loại trừ, dị thường |ΔT| > max(kσ, ΔTmin), mảng gắn bờ, tần suất và dấu theo
     mùa, độ biến động theo thời gian (Mallast 2014), phân loại điểm nghi, Gi* + FDR, RPCA có nhiễu (sự kiện đột xuất), front nhiệt,
     độ đục Dogliotti 2015, Secchi QAA (Lee 2016), góc màu (van der Woerd & Wernand 2018).
   ② Giám sát toàn diện có thêm chỉ số: độ đục Dogliotti, góc màu nước, diệp lục a theo NDCI, MCI, FAI, FDI (công thức nhiều băng: trường fn). */

/* ---------------- ② chỉ số mới trong Giám sát ---------------- */
GS_MAU.mauNuoc = ["#7f4f24", "#c8a96e", "#d9e7a8", "#7fc8a9", "#2a9d8f", "#1d4e89"];
GS_CS.push(
  {id: "TURBD", nhom: "clnuoc", ten: "Độ đục Dogliotti 2015 (FNU, chuyển băng đỏ – NIR)", mau: "duc", lo: 0, hi: 120, don: "FNU", trongNuoc: true,
    can: ng => ["B4", ng === "s2" ? "B8A" : "B8"], fn: (b, ng) => NHC.dogliotti(b.B4, ng === "s2" ? b.B8A : b.B8)},
  {id: "HUE", nhom: "clnuoc", ten: "Góc màu nước α (độ; thấp: nâu, đục; cao: lam, trong)", mau: "mauNuoc", lo: 30, hi: 230, don: "°", trongNuoc: true,
    can: ["B2", "B3", "B4"], fn: (b, ng) => NHC.hue([b.B2, b.B3, b.B4], ng === "s2" ? "MSI10" : "ETM")},
  {id: "CHLN", nhom: "clnuoc", ten: "Diệp lục a theo NDCI (mg/m³, nước giàu dinh dưỡng, S2)", mau: "chl", lo: 0, hi: 60, don: "mg/m³", trongNuoc: true,
    can: ["B4", "B5"], fn: b => { let n = (b.B5 - b.B4) / (b.B5 + b.B4); if (!(n === n)) return NaN; n = Math.max(-0.2216, n); return 14.039 + 86.115 * n + 194.325 * n * n; }},
  {id: "MCI", nhom: "clnuoc", ten: "MCI đỉnh phản xạ 705 nm (tảo nở hoa, S2)", mau: "chl", lo: -0.01, hi: 0.03, trongNuoc: true,
    can: ["B4", "B5", "B6"], fn: b => b.B5 - b.B4 - (b.B6 - b.B4) * (705 - 665) / (740 - 665)},
  {id: "FAI", nhom: "nuoc", ten: "FAI tảo, rong nổi (Hu 2009)", mau: "chl", lo: -0.02, hi: 0.06,
    can: ng => (ng === "s2" ? ["B4", "B8A", "B11"] : ["B4", "B8", "B11"]), fn: (b, ng) => (ng === "s2" ? b.B8A - (b.B4 + (b.B11 - b.B4) * (865 - 665) / (1610 - 665)) : b.B8 - (b.B4 + (b.B11 - b.B4) * (865 - 655) / (1609 - 655)))},
  {id: "FDI", nhom: "nuoc", ten: "FDI vật thể nổi, rác nhựa (Biermann 2020, S2)", mau: "chl", lo: -0.02, hi: 0.06,
    can: ["B6", "B8", "B11"], fn: b => b.B8 - (b.B6 + (b.B11 - b.B6) * ((832.8 - 664.6) / (1612.6 - 664.6)) * 10)});
const _gsCsBien334 = gsCsBien;
gsCsBien = function (id, ng, Bx) {                       // chỉ số công thức nhiều băng (fn): ánh xạ tên băng của nguồn
  const d = gsCsDinh(id); if (!d || !d.fn) return _gsCsBien334.apply(this, arguments);
  const N = GS_NG[ng]; if (!N) return null; const B = Bx || N.bang, can = typeof d.can === "function" ? d.can(ng) : d.can, ten = [], chi = [];
  for (const b of can) { const j = B.indexOf(b); if (j < 0) return null; ten.push(b); chi.push(j); }
  const o = {}, f = v => { for (let q = 0; q < ten.length; q++) o[ten[q]] = v[chi[q]]; const x = d.fn(o, ng); return x === x && isFinite(x) ? x : null; };
  return Object.assign({}, d, {f, chi});
};
try { if (typeof gsVeCS === "function" && gs$("gsCS")) gsVeCS(); } catch (e) { /* bảng giám sát chưa dựng */ }

/* ---------------- ① công cụ Nhiệt và nước ven biển ---------------- */
const NB_NAM = new Date().getFullYear();
const NB = {o: Object.assign({vung: "nhin", dem: 0, A: NB_NAM - 5, B: NB_NAM - 1, t1: 1, t2: 12, n1: 5, n2: 10, may: 60, toiDa: 20, luoi: 250, k: 3, dmin: 1, minHa: 2,
  rBo: 120, rMay: 90, oNen: 2, fMin: 0.3, theta: 0.5, boSGD: 1500, nMin: 4, giR: 150, lop: "phanloai", canh: -1, op: 0.85, thu: false, tab: "nd"}, ls("laymau_hp_nb_v1") || {}),
  tok: 0, chay: false, kq: null, lop: null, diem: null};
const nb$ = id => document.getElementById(id);
function nbLuu() { ls("laymau_hp_nb_v1", NB.o); }
function nbTT(s) { const e = nb$("nbTT"); if (e) e.textContent = s || ""; }
function nbTien(f) { const e = nb$("nbTien"); if (!e) return; e.hidden = f == null; e.firstChild.style.width = Math.round(100 * Math.max(0, Math.min(1, f || 0))) + "%"; }
function nbSo(v, n) { return v == null || v !== v ? "–" : (+v).toFixed(n == null ? 2 : n); }
function nbVungDS() { return typeof tgVungDS === "function" ? tgVungDS() : [["nhin", T("khung nhìn hiện tại"), "v"]]; }
function nbGo(o) { return {vung: o.vung, dem: +o.dem || 0, luoi: +o.luoi, nguon: "ls", A: +o.A, B: +o.B, buoc: "nam", t1: +o.t1, t2: +o.t2, toiDa: +o.toiDa, may: +o.may, gop: ["tv"], cs: ["LST"], them: [], phu: 0}; }
const NB_BANG = ["B1", "B2", "B3", "B4", "B8", "B11", "B12", "ST"];
const NB_LOP_TEN = [null, "xả ấm thường xuyên", "nghi nước ngầm thoát ra", "lạnh thường xuyên", "đổi dấu theo mùa kèm nước đục"];
const NB_LOP_GT = [null, "ấm hơn nước xung quanh ở cả hai mùa, lặp lại qua nhiều cảnh: dòng thải nhiệt (nhà máy điện, khu công nghiệp, nước thải đô thị)",
  "lạnh hơn mùa nóng, ấm hơn mùa lạnh hoặc nhiệt độ ổn định bất thường, nước trong, sát bờ: dấu hiệu nước ngầm thoát ra biển",
  "lạnh hơn nước xung quanh ở cả hai mùa: nước trồi, dòng xả lạnh, nước sông ngầm lạnh",
  "đổi dấu theo mùa, nước đục hơn hẳn: cửa sông, kênh, cống xả nước đục"];
const NB_LOP = {tong: [["phanloai", "Điểm nghi (phân loại)"], ["fW", "Tần suất dị thường ấm"], ["fC", "Tần suất dị thường lạnh"], ["tbN", "ΔT trung bình mùa nóng"], ["tbL", "ΔT trung bình mùa lạnh"],
  ["tsBD", "Độ biến động nhiệt độ so với mặt nước chung"], ["gi", "Điểm nóng thống kê Gi* (FDR 5 %)"], ["sk", "Sự kiện nhiệt đột xuất (RPCA)"], ["ducTB", "Độ đục trung bình (FNU)"],
  ["zsdTB", "Độ trong Secchi trung bình (m)"], ["hueTB", "Góc màu nước trung bình (°)"]],
  canh: [["sst", "Nhiệt độ mặt nước (°C)"], ["dT", "ΔT so với nền (°C)"], ["A", "Dị thường ấm, lạnh"], ["fr", "Front nhiệt (°C/km)"], ["duc", "Độ đục (FNU)"], ["zsd", "Độ trong Secchi (m)"], ["hue", "Góc màu nước (°)"]]};

function nbUoc() {
  const o = NB.o, U = (() => { try { return gsUoc(nbGo(o)); } catch (e) { return null; } })(); if (!U) return null;
  const nC = U.ky.length * o.toiDa, mb = Math.round(nC * U.g.w * U.g.h * 21 / 1e6);
  return {U, nC, mb, txt: T("{y} năm × tối đa {s} cảnh; lưới {w} × {h}, {r} m; bộ nhớ kết quả tối đa ~{m} MB", {y: U.ky.length, s: o.toiDa, w: U.g.w, h: U.g.h, r: U.res.toFixed(0), m: mb})};
}
function nbHTML() {
  const o = NB.o, op = (v, ds) => ds.map(([k, t]) => `<option value="${esc(String(k))}"${String(v) === String(k) ? " selected" : ""}>${esc(t)}</option>`).join("");
  const vs = nbVungDS(), nh = (gp, ten) => { const q = vs.filter(x => x[2] === gp); return q.length ? `<optgroup label="${esc(ten)}">${op(o.vung, q.map(x => [x[0], x[1]]))}</optgroup>` : ""; };
  const nam = []; for (let y = 1984; y <= NB_NAM; y++) nam.push([y, String(y)]); const th = Array.from({length: 12}, (_, k) => [k + 1, String(k + 1)]);
  const so = (id, v, mn, mx, st, w) => `<input id="${id}" type="number" min="${mn}" max="${mx}" step="${st}" value="${esc(String(v))}" style="width:${w || 56}px">`;
  return `<div class="vg-dau"><b>${esc(T("Nhiệt và nước ven biển"))}</b><span style="margin-left:auto"></span><button id="nbThu" type="button" title="${esc(T("thu gọn / mở rộng bảng"))}">${o.thu ? "+" : "–"}</button><button id="nbDong" type="button" title="${esc(T("đóng"))}">×</button>
      <span class="mu" id="nbTT"></span><div id="nbTien" hidden><i></i></div></div>
    <div id="nbBody"${o.thu ? " hidden" : ""}>
      <div class="mu sm">${esc(T("Từng cảnh Landsat 4–9 (nhiệt độ bề mặt, phản xạ): dò dòng nước thải ấm, nước ngầm thoát ra biển, sự kiện nhiệt đột xuất; độ đục, độ trong Secchi, màu nước; thống kê nhiều năm và phân loại điểm nghi."))}</div>
      <div class="nb-o">
        <span>${esc(T("Phạm vi"))}</span><span><select id="nbVung">${nh("v", T("Vùng"))}${nh("x", T("Xã, phường"))}</select> ${esc(T("vùng đệm"))} ${so("nbDem", o.dem, 0, 100, 0.5, 52)} km</span>
        <span>${esc(T("Năm"))}</span><span><select id="nbA">${op(o.A, nam)}</select> – <select id="nbB">${op(o.B, nam)}</select> ${esc(T("tháng"))} <select id="nbT1">${op(o.t1, th)}</select> – <select id="nbT2">${op(o.t2, th)}</select></span>
        <span>${esc(T("Mùa nóng"))}</span><span>${esc(T("tháng"))} <select id="nbN1">${op(o.n1, th)}</select> – <select id="nbN2">${op(o.n2, th)}</select> <span class="mu sm">${esc(T("(các tháng còn lại là mùa lạnh)"))}</span></span>
        <span>${esc(T("Cảnh"))}</span><span>${esc(T("mây ≤"))} ${so("nbMay", o.may, 0, 100, 5, 48)} % · ${esc(T("tối đa"))} ${so("nbToiDa", o.toiDa, 2, 60, 1, 48)} ${esc(T("cảnh/năm"))} · ${esc(T("lưới"))} <select id="nbLuoi">${op(o.luoi, [[150, T("thô (≤ 150 × 150)")], [250, T("vừa (≤ 250 × 250)")], [400, T("chi tiết (≤ 400 × 400, chậm)")]])}</select></span>
        <span>${esc(T("Dị thường"))}</span><span>|ΔT| > ${so("nbK", o.k, 1, 6, 0.5, 44)} σ ${esc(T("và"))} > ${so("nbDmin", o.dmin, 0.2, 5, 0.1, 48)} °C · ${esc(T("mảng ≥"))} ${so("nbMinHa", o.minHa, 0.1, 100, 0.5, 52)} ha · ${esc(T("nền theo ô"))} ${so("nbONen", o.oNen, 0.5, 10, 0.5, 48)} km</span>
        <span>${esc(T("Loại bỏ"))}</span><span>${esc(T("dải ven bờ lẫn nhiệt đất"))} ${so("nbRBo", o.rBo, 0, 500, 10, 52)} m · ${esc(T("viền mây"))} ${so("nbRMay", o.rMay, 0, 500, 10, 52)} m</span>
        <span>${esc(T("Phân loại"))}</span><span>${esc(T("tần suất ≥"))} ${so("nbFMin", o.fMin, 0.05, 1, 0.05, 48)} · ${esc(T("ΔT mùa ≥"))} ${so("nbTheta", o.theta, 0.1, 5, 0.1, 44)} °C · ${esc(T("nước ngầm cách bờ ≤"))} ${so("nbBoSGD", o.boSGD, 100, 10000, 100, 60)} m · ${esc(T("tối thiểu"))} ${so("nbNMin", o.nMin, 2, 30, 1, 40)} ${esc(T("cảnh"))}</span>
      </div>
      <div class="row"><button id="nbChay" type="button" class="on">${NB.chay ? "■ " + esc(T("Dừng")) : "▶ " + esc(T("Chạy"))}</button><span class="mu sm" id="nbUoc"></span></div>
      <div id="nbKQ"${NB.kq ? "" : " hidden"}>
        <div class="vg-tab">${[["nd", "Nhận định"], ["diem", "Điểm nghi"], ["canh", "Các cảnh"], ["bd", "Bản đồ"], ["xuat", "Xuất"]].map(([k, t]) => `<button type="button" data-nbtab="${k}" class="${o.tab === k ? "on" : ""}">${esc(T(t))}</button>`).join("")}</div>
        <div data-nbpane="nd"${o.tab === "nd" ? "" : " hidden"} id="nbND"></div>
        <div data-nbpane="diem"${o.tab === "diem" ? "" : " hidden"} id="nbDiem"></div>
        <div data-nbpane="canh"${o.tab === "canh" ? "" : " hidden"} id="nbCanh"></div>
        <div data-nbpane="bd"${o.tab === "bd" ? "" : " hidden"}><div class="nb-o"><span>${esc(T("Lớp"))}</span><span><select id="nbLop"></select></span><span>${esc(T("Cảnh"))}</span><span><select id="nbCanhC"></select></span>
          <span>${esc(T("Độ đục lớp"))}</span><span><input id="nbOp" type="range" min="0.1" max="1" step="0.05" value="${o.op}" style="width:110px;vertical-align:middle"></span></div><div id="nbLeg"></div></div>
        <div data-nbpane="xuat"${o.tab === "xuat" ? "" : " hidden"}><div class="row"><button type="button" data-nbx="diem">${esc(T("CSV điểm nghi"))}</button><button type="button" data-nbx="canh">${esc(T("CSV các cảnh"))}</button>
          <button type="button" data-nbx="luong">${esc(T("CSV mọi luồng dị thường"))}</button><button type="button" data-nbx="geo">${esc(T("GeoJSON điểm nghi"))}</button><button type="button" data-nbx="tif">${esc(T("GeoTIFF lớp đang xem"))}</button></div>
          <div class="mu sm">${esc(T("Toạ độ điểm nghi là điểm nguồn (ô gần bờ nhất của mảng). GeoTIFF Float32, NaN là không có số liệu."))}</div></div>
      </div>
    </div>`;
}
function nbVe() { const P = nb$("nbP"); if (!P || P.hidden) return; const tt = nb$("nbTT") ? nb$("nbTT").textContent : ""; P.innerHTML = nbHTML(); nbGan(); nbTT(tt); nbHien(); if (NB.kq) nbVeKQ(); }
const NB_SO = {nbDem: "dem", nbMay: "may", nbToiDa: "toiDa", nbK: "k", nbDmin: "dmin", nbMinHa: "minHa", nbONen: "oNen", nbRBo: "rBo", nbRMay: "rMay", nbFMin: "fMin", nbTheta: "theta", nbBoSGD: "boSGD", nbNMin: "nMin"};
function nbDoc() {
  const o = NB.o, v = id => nb$(id) ? nb$(id).value : null;
  if (nb$("nbVung")) o.vung = v("nbVung") || "nhin";
  ["A", "B", "T1", "T2", "N1", "N2", "Luoi"].forEach(k => { const x = v("nb" + k); if (x != null) o[k === "Luoi" ? "luoi" : k.length === 1 ? k : k.toLowerCase()] = +x; });
  Object.entries(NB_SO).forEach(([id, k]) => { const x = +v(id); if (v(id) != null && isFinite(x)) o[k] = x; });
  if (o.A > o.B) o.B = o.A; nbLuu();
}
function nbHien() { const e = nb$("nbUoc"); if (!e) return; const u = nbUoc(); e.textContent = u ? u.txt : T("chưa có phạm vi"); }
function nbGan() {
  const P = nb$("nbP"); if (!P) return;
  P.querySelectorAll(".nb-o select, .nb-o input").forEach(e => { if (e.id === "nbLop" || e.id === "nbCanhC" || e.id === "nbOp") return; e.addEventListener("change", () => { nbDoc(); nbHien(); }); });
  nb$("nbDong").onclick = () => nbMo(false);
  nb$("nbThu").onclick = () => { NB.o.thu = !NB.o.thu; nbLuu(); nb$("nbBody").hidden = NB.o.thu; nb$("nbThu").textContent = NB.o.thu ? "+" : "–"; };
  nb$("nbChay").onclick = nbChay;
  P.querySelectorAll("[data-nbtab]").forEach(b => { b.onclick = () => { NB.o.tab = b.dataset.nbtab; nbLuu(); P.querySelectorAll("[data-nbtab]").forEach(x => x.classList.toggle("on", x === b));
    P.querySelectorAll("[data-nbpane]").forEach(x => { x.hidden = x.dataset.nbpane !== NB.o.tab; }); }; });
  P.querySelectorAll("[data-nbx]").forEach(b => { b.onclick = () => nbXuat(b.dataset.nbx); });
  if (nb$("nbLop")) nb$("nbLop").onchange = () => { NB.o.lop = nb$("nbLop").value; nbLuu(); nbVeLopChon(); nbVeLop(); };
  if (nb$("nbCanhC")) nb$("nbCanhC").onchange = () => { NB.o.canh = +nb$("nbCanhC").value; nbLuu(); nbVeLop(); };
  if (nb$("nbOp")) nb$("nbOp").oninput = () => { NB.o.op = +nb$("nbOp").value; nbLuu(); if (NB.lop) NB.lop.setOpacity(NB.o.op); };
}
function nbMo(on) {
  const P = nb$("nbP"); if (!P) return; P.hidden = on === false ? true : on === true ? false : !P.hidden;
  const b = nb$("bNB"); if (b) b.classList.toggle("on", !P.hidden);
  if (P.hidden) { nbXoaLop(); return; } nbVe(); nbVeLop();
}
function nbXoaLop() { if (NB.lop) { map.removeLayer(NB.lop); NB.lop = null; } if (NB.diem) { map.removeLayer(NB.diem); NB.diem = null; } }

/* ---------------- chạy ---------------- */
function nbDung(tok) { if (tok !== NB.tok) throw Object.assign(new Error("dừng"), {dung: true}); }
function nbThangNong(m, o) { return o.n1 <= o.n2 ? m >= o.n1 && m <= o.n2 : m >= o.n1 || m <= o.n2; }
async function nbChay() {
  if (NB.chay) { NB.tok++; NB.chay = false; nbTien(null); nbTT(T("đã dừng")); const b = nb$("nbChay"); if (b) b.textContent = "▶ " + T("Chạy"); return; }
  nbDoc(); const o = JSON.parse(JSON.stringify(NB.o)), tok = ++NB.tok; NB.chay = true; const bt = nb$("nbChay"); if (bt) bt.textContent = "■ " + T("Dừng");
  try { const K = await nbTinh(o, tok); if (tok !== NB.tok) return; NB.kq = K; NB.o.canh = K.canh.length ? K.canh.length - 1 : -1; nbLuu();
    nb$("nbKQ").hidden = false; nbVeKQ(); nbVeLop();
    nbTT(T("xong: {n} cảnh dùng được, {d} điểm nghi, {l} luồng dị thường", {n: K.canh.length, d: K.dn.length, l: K.canh.reduce((s, c) => s + c.ds.length, 0)}));
  } catch (e) { if (tok === NB.tok && !e.dung) nbTT(T("lỗi: ") + (typeof vgLoiDoc === "function" ? vgLoiDoc(e) : (e.message || e))); }
  finally { if (tok === NB.tok) { NB.chay = false; nbTien(null); const b = nb$("nbChay"); if (b) b.textContent = "▶ " + T("Chạy"); } }
}
async function nbTinh(o, tok) {
  const go = nbGo(o), U = gsUoc(go); if (!U) throw new Error(T("chưa có phạm vi"));
  const g = U.g, w = g.w, h = g.h, N = w * h, V = U.V, vung = gsMatNa(g, V), gr = U.res, pxHa = gr * gr / 1e4;
  let nV = N; if (vung) { nV = 0; for (let i = 0; i < N; i++) if (vung[i]) nV++; } if (nV < 16) throw new Error(T("phạm vi quá nhỏ"));
  if (!U.ky.length) throw new Error(T("không có kỳ nào trong khoảng thời gian"));
  const p0 = CORE.m2ll(g.bb[0], g.bb[1]), p1 = CORE.m2ll(g.bb[2], g.bb[3]);
  const X = {o: go, g, N, nV, vung, ng: "ls", bang: NB_BANG.slice(), tok, luoi: {}, bl: [p0[0], p0[1], p1[0], p1[1]], loi: 0, dung: () => tok !== NB.tok, tien: f => nbTien(f), tt: s => nbTT(s)};
  const ix = {}; X.bang.forEach((b, q) => { ix[b] = q; });
  const rBo = o.rBo / gr, rMay = o.rMay / gr, minPx = Math.max(2, Math.round(o.minHa / pxHa)), oNen = Math.max(4, Math.round(o.oNen * 1000 / gr));
  const canh = [], datC = new Uint16Array(N), nuocC = new Uint16Array(N);
  for (let k = 0; k < U.ky.length; k++) {
    nbDung(tok); const P = U.ky[k]; nbTT(T("năm {k}: đang tìm cảnh…", {k: P.nhan}));
    const KQ = await gsDocKy(P, X, k, U.ky.length); nbDung(tok);
    const ngays = KQ.ngay || [...new Set((KQ.st.ds || []).map(s => s.ngay))].sort();
    for (let d = 0; d < KQ.D; d++) {
      const B = b => KQ.B[ix[b]].subarray(d * N, (d + 1) * N), st = B("ST"), b3 = B("B3"), b11 = B("B11"), b1 = B("B1"), b2 = B("B2"), b4 = B("B4"), b8 = B("B8");
      const hop = new Uint8Array(N), nuoc = new Uint8Array(N); let nHop = 0, coB1 = 0;
      for (let i = 0; i < N; i++) { if (vung && !vung[i]) continue; if (!(st[i] === st[i] && b3[i] === b3[i] && b11[i] === b11[i])) continue; hop[i] = 1; nHop++;
        const mw = (b3[i] - b11[i]) / (b3[i] + b11[i]); if (mw > 0) { nuoc[i] = 1; nuocC[i]++; } else datC[i]++; if (b1[i] === b1[i]) coB1++; }
      if (nHop < 0.05 * nV) continue;
      const M = NHC.matNaSST(nuoc, hop, w, h, {vung, rBo, rMay}); if (M.nDung < Math.max(30, 4 * minPx)) continue;
      const sst = new Float32Array(N).fill(NaN); for (let i = 0; i < N; i++) if (M.m[i]) sst[i] = st[i];
      const NN = NHC.nen(sst, M.m, w, h, {o: oNen, lap: 2, k: 2.5, dmin: 0.8 * o.dmin}); if (!NN) continue;
      const dT = new Float32Array(N).fill(NaN); for (let i = 0; i < N; i++) if (M.m[i]) dT[i] = sst[i] - NN.B[i];
      const duc = new Float32Array(N).fill(NaN), zsd = coB1 ? new Float32Array(N).fill(NaN) : null, hue = new Float32Array(N).fill(NaN);
      for (let i = 0; i < N; i++) { if (!nuoc[i] || !hop[i]) continue; duc[i] = NHC.dogliotti(b4[i], b8[i]);
        if (zsd && b1[i] > 0) { const q = NHC.qaa([b1[i], b2[i], b3[i], b4[i]], "L8", 30); if (q) zsd[i] = q.zsd; }
        hue[i] = b1[i] > 0 ? NHC.hue([b1[i], b2[i], b3[i], b4[i]], "OLI") : NHC.hue([b2[i], b3[i], b4[i]], "ETM"); }
      const tvD = NHC.ben(duc, M.m).tv, phu = new Float32Array(N).fill(NaN); if (tvD > 0) for (let i = 0; i < N; i++) if (M.m[i] && duc[i] === duc[i]) phu[i] = duc[i] / tvD;
      const PH = NHC.phatHien(dT, M.m, w, h, {k: o.k, s: NN.s, dmin: o.dmin, minPx, dBo: M.dBo, phu, vanh: 3});
      const ngay = ngays[d] || P.nhan, thang = +String(ngay).slice(5, 7) || 6, x = +String(ngay).slice(0, 4) + ((thang - 0.5) / 12);
      canh.push({ngay, x, nong: nbThangNong(thang, o), sst, dT, A: PH.A, ds: PH.ds, s: NN.s, phu, duc, zsd, hue, nDung: M.nDung, nHop, coB1: coB1 > 0,
        tv: NHC.ben(sst, M.m).tv, tvDuc: tvD, tvZsd: zsd ? NHC.ben(zsd, null).tv : NaN, tvHue: NHC.ben(hue, null).tv});
      await gsNghi(1);
    }
    nbTien((k + 1) / U.ky.length);
  }
  canh.sort((a, b) => (a.ngay < b.ngay ? -1 : 1));
  if (!canh.length) throw new Error(T("không có cảnh nào đủ mặt nước quang đãng"));
  nbTT(T("đang tổng hợp {n} cảnh…", {n: canh.length})); await gsNghi(1);
  // đất cố định -> khoảng cách tới bờ
  const dat = new Uint8Array(N); for (let i = 0; i < N; i++) if (datC[i] > nuocC[i]) dat[i] = 1;
  const dBo = NHC.edt(dat, w, h);
  canh.forEach(c => { c.ds.forEach(q => { const ll = CORE.pixToLL(g, (q.nguon % w) + 0.5, Math.floor(q.nguon / w) + 0.5); q.lon = ll[0]; q.lat = ll[1]; q.ha = q.n * pxHa; q.ganM = dBo[q.nguon] * gr; q.xaM = q.xa * gr; q.nhietDu = q.tb * q.ha; }); });
  const H = NHC.tongHop(canh.map(c => ({dT: c.dT, A: c.A, nong: c.nong, sst: c.sst, phu: c.phu})), w, h, {nMin: o.nMin});
  const C = NHC.phanLoai(H, w, h, {fMin: o.fMin, theta: o.theta, dmin: o.dmin, sdMax: 0.7, ducMax: 1.5, boSGD: o.boSGD / gr, dBo});
  const DN = NHC.diemNghi(C, H, w, h, {dBo, minPx}), dn = DN.ds.map((q, j) => { const ll = CORE.pixToLL(g, (q.nguon % w) + 0.5, Math.floor(q.nguon / w) + 0.5);
    return Object.assign(q, {stt: j + 1, lon: ll[0], lat: ll[1], ha: q.n * pxHa, ganM: q.gan * gr}); });
  await gsNghi(1);
  // Gi* trên tần suất dị thường ấm
  const mG = new Uint8Array(N); for (let i = 0; i < N; i++) if (H.fW[i] === H.fW[i]) mG[i] = 1;
  const z = NHC.gi(H.fW, mG, w, h, Math.max(1, Math.round(o.giR / gr))), F = NHC.fdr(z, 0.05), gi = new Float32Array(N).fill(NaN);
  for (let i = 0; i < N; i++) if (z[i] === z[i]) gi[i] = z[i] >= F.zc ? 1 : z[i] <= -F.zc ? -1 : 0;
  // RPCA có nhiễu: sự kiện đột xuất
  nbTT(T("đang tách sự kiện đột xuất (RPCA)…")); await gsNghi(1);
  const T_ = canh.length, nNgu = Math.max(o.nMin, Math.ceil(0.4 * T_)); let nE = 0; for (let i = 0; i < N; i++) if (H.nObs[i] >= nNgu) nE++;
  const buoc = Math.max(1, Math.ceil(nE * T_ / 2.5e6)), mR = new Uint8Array(N); let dem = 0; for (let i = 0; i < N; i++) if (H.nObs[i] >= nNgu && (dem++ % buoc === 0)) mR[i] = 1;
  const R = T_ >= 4 && nE >= 16 ? NHC.rpca(canh.map(c => c.dT), mR, {k: 3}) : null, sk = new Float32Array(N).fill(NaN), suKien = [];
  if (R) { for (let i = 0; i < N; i++) if (mR[i]) sk[i] = 0;
    R.S.forEach((S, t) => { const cand = new Int8Array(N); for (let i = 0; i < N; i++) { const s = S[i]; if (s === s && Math.abs(s) >= o.dmin && s !== 0) cand[i] = s > 0 ? 1 : -1; }
      const lb = NHC.nhan(cand, w, h), st2 = {}; for (let i = 0; i < N; i++) { const id = lb.L[i]; if (!id) continue; const q = st2[id] || (st2[id] = {n: 0, sx: 0, sy: 0, cuc: 0, dau: cand[i]}); q.n++; q.sx += i % w; q.sy += (i / w) | 0; if (Math.abs(S[i]) > Math.abs(q.cuc)) q.cuc = S[i]; }
      Object.values(st2).forEach(q => { if (q.n * buoc < minPx) return; const cx = q.sx / q.n, cy = q.sy / q.n, ll = CORE.pixToLL(g, cx + 0.5, cy + 0.5);
        suKien.push({ngay: canh[t].ngay, t, dau: q.dau, n: q.n * buoc, ha: q.n * buoc * pxHa, cuc: q.cuc, lon: ll[0], lat: ll[1]}); });
      for (let i = 0; i < N; i++) if (cand[i] && sk[i] === sk[i]) sk[i]++; }); }
  suKien.sort((a, b) => Math.abs(b.cuc) * b.ha - Math.abs(a.cuc) * a.ha);
  // trung bình chất lượng nước, xu thế theo cảnh
  const tbMap = key => { const s = new Float64Array(N), n = new Uint16Array(N), out = new Float32Array(N).fill(NaN); canh.forEach(c => { const a = c[key]; if (!a) return; for (let i = 0; i < N; i++) if (a[i] === a[i]) { s[i] += a[i]; n[i]++; } });
    for (let i = 0; i < N; i++) if (n[i]) out[i] = s[i] / n[i]; return out; };
  const xs = canh.map(c => c.x), xu = ys => { const S = GSC.sen(xs, ys), M2 = GSC.mk(ys); return {b: S.b, p: M2.p, n: S.n}; };
  const nong = canh.filter(c => c.nong).length;
  return {o, g, w, h, N, gr, pxHa, vung, ten: V.ten, mp: V.mp || null, dem: +o.dem || 0, canh, H, C, dn, dBo, z, gi, zc: F.zc, nGi: F.n, R: R ? {it: R.it, hang: R.hang, sigma: R.sigma, buoc} : null, sk, suKien,
    ducTB: tbMap("duc"), zsdTB: tbMap("zsd"), hueTB: tbMap("hue"), nong, lanh: canh.length - nong, sTV: NHC.ben(Float32Array.from(canh.map(c => c.s))).tv,
    xuSST: xu(canh.map(c => c.tv)), xuDuc: xu(canh.map(c => c.tvDuc)), xuZsd: xu(canh.map(c => c.tvZsd)), luc: new Date().toISOString(), X0: {loi: X.loi, loiMau: X.loiMau}};
}

/* ---------------- kết quả ---------------- */
function nbTenLop(l) { return T(NB_LOP_TEN[l] || ""); }
function nbLL(lat, lon) { return `${(+lat).toFixed(5)}, ${(+lon).toFixed(5)}`; }
function nbXuChu(x, don) { if (!x || !(x.b === x.b)) return T("không đủ số liệu"); const p = x.p;
  return T("{b} {d}/năm, p = {p}", {b: (x.b > 0 ? "+" : "") + x.b.toFixed(don === "°C" ? 3 : 2), d: don, p: p === p ? (p < 0.001 ? "< 0,001" : p.toFixed(3)) : "–"}) + (p < 0.05 ? " (" + T("có ý nghĩa") + ")" : ""); }
function nbNhanDinhHTML(K) {
  const dem = l => K.dn.filter(q => q.lop === l), mo = (q, l) => {
    if (l === 1) return T("Lớn nhất: {ll}, {ha} ha, xuất hiện ở {f} % số cảnh; ΔT trung bình mùa nóng {n} °C, mùa lạnh {c} °C; cách bờ {m} m.", {ll: nbLL(q.lat, q.lon), ha: nbSo(q.ha, 1), f: Math.round(100 * q.fW), n: nbSo(q.tbN, 1), c: nbSo(q.tbL, 1), m: Math.round(q.ganM)});
    if (l === 2) return T("Rõ nhất: {ll}, {ha} ha; ΔT mùa nóng {n} °C, mùa lạnh {c} °C, độ biến động nhiệt độ bằng {b} lần mặt nước chung, độ đục {d} lần trung vị; cách bờ {m} m.", {ll: nbLL(q.lat, q.lon), ha: nbSo(q.ha, 1), n: nbSo(q.tbN, 1), c: nbSo(q.tbL, 1), b: nbSo(q.tsBD, 2), d: nbSo(q.duc, 1), m: Math.round(q.ganM)});
    return T("Lớn nhất: {ll}, {ha} ha; ΔT mùa nóng {n} °C, mùa lạnh {c} °C.", {ll: nbLL(q.lat, q.lon), ha: nbSo(q.ha, 1), n: nbSo(q.tbN, 1), c: nbSo(q.tbL, 1)}); };
  let h = `<p class="gs-tom">${esc(T("Đã phân tích {n} cảnh Landsat ({a} – {b}): {m} cảnh mùa nóng, {l} cảnh mùa lạnh; độ lệch bền của nhiệt độ mặt nước quanh nền trung vị {s} °C.", {n: K.canh.length, a: K.canh[0].ngay, b: K.canh[K.canh.length - 1].ngay, m: K.nong, l: K.lanh, s: nbSo(K.sTV, 2)}))}</p>`;
  [1, 2, 3, 4].forEach(l => { const ds = dem(l); const tc = l === 2 ? "vua" : ds.length && ds[0].nObs >= 10 ? "cao" : "vua";
    h += gsThe("", `${["", "♨", "⇡", "❄", "≋"][l]} ${T(NB_LOP_TEN[l]).replace(/^./, s => s.toUpperCase())}: ${ds.length ? T("{n} điểm", {n: ds.length}) : T("không thấy")}`,
      `<p>${esc(T(NB_LOP_GT[l]))}.</p>` + (ds.length ? `<p>${esc(mo(ds[0], l))}</p>` : ""), ds.length ? tc : null); });
  if (K.suKien.length) h += gsThe("", "⚡ " + T("Sự kiện nhiệt đột xuất: {n}", {n: K.suKien.length}), `<p>${esc(T("Phần thưa của phân tách hạng thấp + thưa (RPCA): dị thường chỉ xuất hiện ở một vài cảnh, không thuộc mẫu hình lặp lại. Lớn nhất: {d}, {ll}, {ha} ha, {t} °C.", {d: K.suKien[0].ngay, ll: nbLL(K.suKien[0].lat, K.suKien[0].lon), ha: nbSo(K.suKien[0].ha, 1), t: nbSo(K.suKien[0].cuc, 1)}))}</p>`, "vua");
  h += `<h3 class="gs-h3">${esc(T("Chất lượng nước"))}</h3><ul>` +
    `<li>${esc(T("Nhiệt độ mặt nước trung vị theo cảnh: xu thế {x}.", {x: nbXuChu(K.xuSST, "°C")}))}</li>` +
    `<li>${esc(T("Độ đục trung vị (Dogliotti 2015): xu thế {x}.", {x: nbXuChu(K.xuDuc, "FNU")}))}</li>` +
    `<li>${esc(K.canh.some(c => c.coB1) ? T("Độ trong Secchi trung vị (QAA, Lee 2016; chỉ cảnh Landsat 8, 9 có băng 443 nm): xu thế {x}.", {x: nbXuChu(K.xuZsd, "m")}) : T("Không có cảnh Landsat 8, 9 (băng 443 nm) nên không tính độ trong Secchi."))}</li></ul>`;
  h += `<p class="mu sm">${esc(T("Điểm nóng Gi* (FDR 5 %) trên tần suất dị thường ấm: {n} ô có ý nghĩa.", {n: K.nGi}))} ${K.R ? esc(T("RPCA: hạng {r}, σ nhiễu {s} °C, {i} vòng.", {r: K.R.hang, s: nbSo(K.R.sigma, 2), i: K.R.it})) : ""}</p>`;
  h += `<details><summary>${esc(T("Giới hạn và cách kiểm chứng"))}</summary><ul class="sm">` + [
    "Băng nhiệt Landsat có kích thước gốc 100 m (Landsat 8, 9), 120 m (Landsat 4, 5), 60 m (Landsat 7), đã nội suy về 30 m: luồng hẹp hơn hai, ba ô gốc khó thấy, dải sát bờ lẫn nhiệt đất nên bị loại theo bề rộng đã chọn.",
    "Ảnh chụp khoảng 10 giờ sáng: đất nóng hơn nước, nước nông ven bờ ấm lên nhanh; thuỷ triều, gió, dòng chảy làm luồng đổi hình dạng giữa các cảnh.",
    "Nhiệt độ bề mặt Landsat là lớp màng mỏng trên mặt nước, sai số tuyệt đối khoảng 1 – 2 K; phương pháp dựa vào chênh lệch tương đối trong cùng cảnh nên ít bị ảnh hưởng.",
    "Nghi nước ngầm chỉ là dấu hiệu nhiệt: cần đo thực địa nhiệt độ, độ mặn (độ dẫn điện), radon-222 hoặc radium để khẳng định; dòng xả ấm cần đối chiếu vị trí cửa xả, nhà máy.",
    "Phản xạ mặt đất Landsat chưa hiệu chỉnh khí quyển riêng cho nước: độ đục, Secchi, màu nước dùng để so sánh tương đối theo không gian và thời gian; hệ số Dogliotti là hệ số chung, nên hiệu chỉnh bằng số đo tại chỗ."].map(s => `<li>${esc(T(s))}</li>`).join("") + "</ul></details>";
  return h;
}
function nbVeKQ() {
  const K = NB.kq; if (!K || !nb$("nbND")) return;
  nb$("nbND").innerHTML = nbNhanDinhHTML(K);
  nb$("nbDiem").innerHTML = K.dn.length ? `<table class="nb-tb"><tr><th>#</th><th>${esc(T("Loại"))}</th><th class="so">${esc(T("Diện tích"))}</th><th class="so">${esc(T("Cách bờ"))}</th><th class="so">${esc(T("Tần suất ấm"))}</th><th class="so">${esc(T("Tần suất lạnh"))}</th><th class="so">${esc(T("ΔT mùa nóng"))}</th><th class="so">${esc(T("ΔT mùa lạnh"))}</th><th class="so">${esc(T("Độ biến động"))}</th><th class="so">${esc(T("Độ đục (lần)"))}</th><th class="so">${esc(T("Số cảnh"))}</th><th>${esc(T("Toạ độ"))}</th></tr>` +
    K.dn.map(q => `<tr data-nbd="${q.stt}"><td>${q.stt}</td><td><i class="nb-sw" style="background:${NHC.LOP[q.lop].mau}"></i>${esc(nbTenLop(q.lop))}</td><td class="so">${nbSo(q.ha, 1)} ha</td><td class="so">${Math.round(q.ganM)} m</td><td class="so">${Math.round(100 * q.fW)} %</td><td class="so">${Math.round(100 * q.fC)} %</td>` +
      `<td class="so">${nbSo(q.tbN, 1)}</td><td class="so">${nbSo(q.tbL, 1)}</td><td class="so">${nbSo(q.tsBD, 2)}</td><td class="so">${nbSo(q.duc, 1)}</td><td class="so">${nbSo(q.nObs, 0)}</td><td>${nbLL(q.lat, q.lon)}</td></tr>`).join("") + "</table>" +
    `<p class="mu sm">${esc(T("Nhấp một dòng để đến điểm. Độ biến động: độ lệch chuẩn nhiệt độ qua các cảnh chia cho mức chung của mặt nước (nhỏ hơn 1 là ổn định hơn). Độ đục: so với trung vị mặt nước của từng cảnh."))}</p>` : `<p class="mu">${esc(T("Không có điểm nghi với các ngưỡng hiện tại."))}</p>`;
  if (K.suKien.length) nb$("nbDiem").innerHTML += `<h3 class="gs-h3">${esc(T("Sự kiện nhiệt đột xuất (RPCA)"))}</h3><table class="nb-tb"><tr><th>${esc(T("Ngày"))}</th><th>${esc(T("Loại"))}</th><th class="so">${esc(T("Diện tích"))}</th><th class="so">ΔT</th><th>${esc(T("Toạ độ"))}</th></tr>` +
    K.suKien.slice(0, 50).map((q, j) => `<tr data-nbs="${j}"><td>${esc(q.ngay)}</td><td>${esc(q.dau > 0 ? T("ấm") : T("lạnh"))}</td><td class="so">${nbSo(q.ha, 1)} ha</td><td class="so">${nbSo(q.cuc, 1)}</td><td>${nbLL(q.lat, q.lon)}</td></tr>`).join("") + "</table>";
  nb$("nbCanh").innerHTML = nbSvgChuoi(K) + `<table class="nb-tb"><tr><th>${esc(T("Ngày"))}</th><th>${esc(T("Mùa"))}</th><th class="so">${esc(T("Nước quang đãng"))}</th><th class="so">${esc(T("SST trung vị"))}</th><th class="so">σ</th><th class="so">${esc(T("Luồng ấm"))}</th><th class="so">${esc(T("Luồng lạnh"))}</th><th class="so">${esc(T("ΔT lớn nhất"))}</th><th class="so">${esc(T("Độ đục"))}</th><th class="so">Secchi</th></tr>` +
    K.canh.map((c, j) => { const am = c.ds.filter(q => q.dau > 0), la = c.ds.filter(q => q.dau < 0), mx = c.ds.length ? c.ds.reduce((a, q) => (Math.abs(q.cuc) > Math.abs(a) ? q.cuc : a), 0) : NaN;
      return `<tr data-nbc="${j}"${j === NB.o.canh ? ' class="nb-chon"' : ""}><td>${esc(c.ngay)}</td><td>${esc(c.nong ? T("nóng") : T("lạnh"))}</td><td class="so">${nbSo(c.nDung * K.pxHa, 0)} ha</td><td class="so">${nbSo(c.tv, 1)} °C</td><td class="so">${nbSo(c.s, 2)}</td><td class="so">${am.length}</td><td class="so">${la.length}</td><td class="so">${nbSo(mx, 1)}</td><td class="so">${nbSo(c.tvDuc, 1)}</td><td class="so">${nbSo(c.tvZsd, 2)}</td></tr>`; }).join("") + "</table>";
  const P = nb$("nbP");
  P.querySelectorAll("[data-nbd]").forEach(tr => { tr.onclick = () => { const q = K.dn.find(x => x.stt === +tr.dataset.nbd); if (q) { map.setView([q.lat, q.lon], Math.max(map.getZoom(), 14)); NB.o.lop = "phanloai"; nbVeLopChon(); nbVeLop(); } }; });
  P.querySelectorAll("[data-nbs]").forEach(tr => { tr.onclick = () => { const q = K.suKien[+tr.dataset.nbs]; if (q) { map.setView([q.lat, q.lon], Math.max(map.getZoom(), 14)); NB.o.canh = q.t; NB.o.lop = "dT"; nbVeLopChon(); nbVeLop(); } }; });
  P.querySelectorAll("[data-nbc]").forEach(tr => { tr.onclick = () => { NB.o.canh = +tr.dataset.nbc; if (!NB_LOP.canh.some(x => x[0] === NB.o.lop)) NB.o.lop = "dT"; nbLuu(); P.querySelectorAll("[data-nbc]").forEach(x => x.classList.toggle("nb-chon", x === tr)); nbVeLopChon(); nbVeLop(); }; });
  nbVeLopChon();
}
function nbSvgChuoi(K) {                                     // nhiệt độ mặt nước trung vị và độ đục trung vị theo cảnh
  const c = K.canh; if (c.length < 2) return ""; const W = 520, H = 150, Lm = 42, Rm = 42, Tp = 8, Bm = 30, x0 = c[0].x, x1 = c[c.length - 1].x || x0 + 1;
  const ys = c.map(q => q.tv).filter(v => v === v), ds = c.map(q => q.tvDuc).filter(v => v === v); if (!ys.length) return "";
  const lo = Math.min(...ys) - 0.5, hi = Math.max(...ys) + 0.5, dl = 0, dh = Math.max(1, ...ds) * 1.1, X = x => Lm + (x - x0) / Math.max(1e-6, x1 - x0) * (W - Lm - Rm), Y = v => Tp + (hi - v) / (hi - lo) * (H - Tp - Bm), Y2 = v => Tp + (dh - v) / (dh - dl) * (H - Tp - Bm);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" data-ten="nhiet_nuoc_ven_bien" font-family="sans-serif" font-size="10">`;
  for (let k = 0; k <= 3; k++) { const v = lo + (hi - lo) * k / 3, yy = Y(v); s += `<line x1="${Lm}" x2="${W - Rm}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="#eaecf0"/><text x="${Lm - 4}" y="${(yy + 3).toFixed(1)}" text-anchor="end" fill="#b42318">${v.toFixed(1)}</text><text x="${W - Rm + 4}" y="${(Y2(dl + (dh - dl) * k / 3) + 3).toFixed(1)}" fill="#8a6d00">${(dl + (dh - dl) * k / 3).toFixed(0)}</text>`; }
  for (let y = Math.ceil(x0); y <= Math.floor(x1); y++) s += `<text x="${X(y).toFixed(1)}" y="${H - Bm + 13}" text-anchor="middle" fill="#667085">${y}</text>`;
  s += `<path d="${c.filter(q => q.tvDuc === q.tvDuc).map((q, j) => `${j ? "L" : "M"}${X(q.x).toFixed(1)},${Y2(q.tvDuc).toFixed(1)}`).join("")}" fill="none" stroke="#b8860b" stroke-width="1.2" stroke-dasharray="4 3"/>`;
  c.forEach(q => { if (q.tv === q.tv) s += `<circle cx="${X(q.x).toFixed(1)}" cy="${Y(q.tv).toFixed(1)}" r="3" fill="${q.nong ? "#d7301f" : "#2166ac"}"/>`; });
  s += `<text x="${Lm}" y="${H - 4}" fill="#344054">● ${esc(T("SST trung vị (°C): đỏ mùa nóng, lam mùa lạnh"))}  ┄ ${esc(T("độ đục trung vị (FNU)"))}</text></svg>`;
  return s;
}
function nbVeLopChon() {
  const K = NB.kq, s = nb$("nbLop"), c = nb$("nbCanhC"); if (!K || !s) return;
  s.innerHTML = `<optgroup label="${esc(T("Tổng hợp nhiều cảnh"))}">` + NB_LOP.tong.map(([k, t]) => `<option value="${k}">${esc(T(t))}</option>`).join("") + `</optgroup><optgroup label="${esc(T("Từng cảnh"))}">` +
    NB_LOP.canh.map(([k, t]) => `<option value="${k}">${esc(T(t))}</option>`).join("") + "</optgroup>";
  if (![...NB_LOP.tong, ...NB_LOP.canh].some(x => x[0] === NB.o.lop)) NB.o.lop = "phanloai"; s.value = NB.o.lop;
  c.innerHTML = K.canh.map((q, j) => `<option value="${j}">${esc(q.ngay)} (${esc(q.nong ? T("nóng") : T("lạnh"))})</option>`).join(""); if (!(NB.o.canh >= 0 && NB.o.canh < K.canh.length)) NB.o.canh = K.canh.length - 1; c.value = String(NB.o.canh);
  c.disabled = !NB_LOP.canh.some(x => x[0] === NB.o.lop);
}

/* ---------------- bản đồ ---------------- */
function nbPV(a, m) { const v = []; for (let i = 0; i < a.length; i += Math.max(1, Math.floor(a.length / 20000))) if (a[i] === a[i] && (!m || m[i])) v.push(a[i]); v.sort((p, q) => p - q);
  return v.length ? [v[Math.floor(0.02 * (v.length - 1))], v[Math.floor(0.98 * (v.length - 1))]] : [0, 1]; }
function nbDuLieuLop(K, k) {                                 // -> {v | mau(i), lo, hi, pal, roi: [[giá trị, màu, tên]...], don}
  const c = K.canh[NB.o.canh] || K.canh[K.canh.length - 1];
  if (k === "phanloai") return {roi: [1, 2, 3, 4].map(l => [l, NHC.LOP[l].mau, nbTenLop(l)]), v: K.C, bo0: true};
  if (k === "gi") return {roi: [[1, "#d7301f", T("điểm nóng")], [-1, "#2166ac", T("điểm lạnh")]], v: K.gi};
  if (k === "A") return {roi: [[1, "#d7301f", T("dị thường ấm")], [-1, "#2166ac", T("dị thường lạnh")]], v: c.A, bo0: true};
  if (k === "fW" || k === "fC") return {v: K.H[k], lo: 0, hi: 1, pal: "tsn", don: ""};
  if (k === "tbN" || k === "tbL" || k === "dT") { const v = k === "dT" ? c.dT : K.H[k], r = Math.max(1.5, ...nbPV(v).map(Math.abs)); return {v, lo: -r, hi: r, pal: "rdbu", don: "°C"}; }
  if (k === "tsBD") return {v: K.H.tsBD, lo: 0.3, hi: 1.7, pal: "rdbu", don: ""};
  if (k === "sk") { let mx = 1; for (let i = 0; i < K.sk.length; i++) if (K.sk[i] > mx) mx = K.sk[i]; return {v: K.sk, lo: 0, hi: mx, pal: "mat", don: T("lần")}; }
  if (k === "sst") { const p = nbPV(c.sst); return {v: c.sst, lo: p[0], hi: p[1], pal: "nhiet", don: "°C"}; }
  if (k === "fr") { const f = NHC.front(c.sst, c.sst.map(x => (x === x ? 1 : 0)), K.w, K.h, K.gr), p = nbPV(f); return {v: f, lo: 0, hi: Math.max(p[1], 0.5), pal: "mat", don: "°C/km"}; }
  const v = {duc: c.duc, zsd: c.zsd, hue: c.hue, ducTB: K.ducTB, zsdTB: K.zsdTB, hueTB: K.hueTB}[k]; if (!v) return null;
  const hueL = k === "hue" || k === "hueTB", p = nbPV(v); return {v, lo: hueL ? 30 : 0, hi: hueL ? 230 : p[1], pal: hueL ? "mauNuoc" : k.startsWith("zsd") ? "viridis" : "duc", don: hueL ? "°" : k.startsWith("zsd") ? "m" : "FNU"};
}
function nbCanvas(K, D) {
  const N = K.N, c = document.createElement("canvas"); c.width = K.w; c.height = K.h; const x = c.getContext("2d"); if (!x) return c;
  const im = x.createImageData(K.w, K.h), d = im.data, hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  if (D.roi) { const mau = {}; D.roi.forEach(([v, m]) => { mau[v] = hex(m); }); for (let i = 0; i < N; i++) { const m = mau[D.v[i]]; if (!m) continue; d[i * 4] = m[0]; d[i * 4 + 1] = m[1]; d[i * 4 + 2] = m[2]; d[i * 4 + 3] = 235; } }
  else { const lut = gsLut(D.pal), r = D.hi - D.lo || 1; for (let i = 0; i < N; i++) { const v = D.v[i]; if (!(v === v)) continue; const t = Math.max(0, Math.min(255, Math.round((v - D.lo) / r * 255)));
    d[i * 4] = lut[t * 3]; d[i * 4 + 1] = lut[t * 3 + 1]; d[i * 4 + 2] = lut[t * 3 + 2]; d[i * 4 + 3] = 230; } }
  x.putImageData(im, 0, 0); return c;
}
function nbVeLop() {
  nbXoaLop(); const K = NB.kq, P = nb$("nbP"); if (!K || !P || P.hidden) return;
  const D = nbDuLieuLop(K, NB.o.lop), leg = nb$("nbLeg"); if (!D) { if (leg) leg.innerHTML = ""; return; }
  const g = K.g, a = CORE.m2ll(g.bb[0], g.bb[1]), b = CORE.m2ll(g.bb[2], g.bb[3]);
  NB.lop = L.imageOverlay(nbCanvas(K, D).toDataURL(), [[a[1], a[0]], [b[1], b[0]]], {opacity: NB.o.op, interactive: false, pmIgnore: true, zIndex: 463}).addTo(map);
  const el = NB.lop.getElement && NB.lop.getElement(); if (el) el.style.imageRendering = "pixelated";
  if (leg) leg.innerHTML = `<div class="leg">` + (D.roi ? D.roi.map(([v, m, t]) => `<span><i style="background:${m}"></i>${esc(t)}</span>`).join("")
    : `<span><i class="ramp" style="background:linear-gradient(90deg,${(GS_MAU[D.pal] || GS_MAU.viridis).join(",")})"></i> ${nbSo(D.lo, 2)} … ${nbSo(D.hi, 2)} ${esc(D.don || "")}</span>`) + "</div>";
  NB.diem = L.layerGroup(K.dn.map(q => L.circleMarker([q.lat, q.lon], {radius: 6, color: "#fff", weight: 1.5, fillColor: NHC.LOP[q.lop].mau, fillOpacity: 0.95, pmIgnore: true})
    .bindPopup(`<b>#${q.stt} ${esc(nbTenLop(q.lop))}</b><br>${esc(T("{ha} ha, cách bờ {m} m", {ha: nbSo(q.ha, 1), m: Math.round(q.ganM)}))}<br>${esc(T("ΔT mùa nóng {n} °C, mùa lạnh {c} °C", {n: nbSo(q.tbN, 1), c: nbSo(q.tbL, 1)}))}`))).addTo(map);
}

/* ---------------- xuất ---------------- */
function nbTenTep(them) { const K = NB.kq; return ("nhiet_ven_bien_" + [K.ten || "", K.canh[0].ngay, K.canh[K.canh.length - 1].ngay, them, stamp()].map(s => String(s).replace(/[^\p{L}\p{N}_-]+/gu, "_")).filter(Boolean).join("_")).slice(0, 150); }
function nbXuat(k) {
  const K = NB.kq; if (!K) return;
  if (k === "diem") { download(nbTenTep("diem_nghi") + ".csv", CORE.toCSV(K.dn.map(q => ({stt: q.stt, loai: NHC.LOP[q.lop].ma, ten_loai: nbTenLop(q.lop), dien_tich_ha: +q.ha.toFixed(3), cach_bo_m: Math.round(q.ganM),
    tan_suat_am: +q.fW.toFixed(3), tan_suat_lanh: +q.fC.toFixed(3), dT_mua_nong: q.tbN === q.tbN ? +q.tbN.toFixed(3) : "", dT_mua_lanh: q.tbL === q.tbL ? +q.tbL.toFixed(3) : "", do_bien_dong: q.tsBD === q.tsBD ? +q.tsBD.toFixed(3) : "",
    do_duc_lan: q.duc === q.duc ? +q.duc.toFixed(3) : "", so_canh_tb: +q.nObs.toFixed(1), vi_do: +q.lat.toFixed(6), kinh_do: +q.lon.toFixed(6)})),
    ["stt", "loai", "ten_loai", "dien_tich_ha", "cach_bo_m", "tan_suat_am", "tan_suat_lanh", "dT_mua_nong", "dT_mua_lanh", "do_bien_dong", "do_duc_lan", "so_canh_tb", "vi_do", "kinh_do"]), "text/csv"); return; }
  if (k === "canh") { download(nbTenTep("cac_canh") + ".csv", CORE.toCSV(K.canh.map(c => ({ngay: c.ngay, mua: c.nong ? "nong" : "lanh", nuoc_quang_ha: +(c.nDung * K.pxHa).toFixed(2), sst_trung_vi: +c.tv.toFixed(3), sigma_ben: +c.s.toFixed(3),
    so_luong_am: c.ds.filter(q => q.dau > 0).length, so_luong_lanh: c.ds.filter(q => q.dau < 0).length, do_duc_tv: c.tvDuc === c.tvDuc ? +c.tvDuc.toFixed(3) : "", secchi_tv: c.tvZsd === c.tvZsd ? +c.tvZsd.toFixed(3) : "", goc_mau_tv: c.tvHue === c.tvHue ? +c.tvHue.toFixed(2) : "", co_bang_443: c.coB1 ? 1 : 0})),
    ["ngay", "mua", "nuoc_quang_ha", "sst_trung_vi", "sigma_ben", "so_luong_am", "so_luong_lanh", "do_duc_tv", "secchi_tv", "goc_mau_tv", "co_bang_443"]), "text/csv"); return; }
  if (k === "luong") { const rows = []; K.canh.forEach(c => c.ds.forEach(q => rows.push({ngay: c.ngay, mua: c.nong ? "nong" : "lanh", dau: q.dau > 0 ? "am" : "lanh", dien_tich_ha: +q.ha.toFixed(3), dT_tb: +q.tb.toFixed(3), dT_cuc: +q.cuc.toFixed(3),
    cach_bo_m: Math.round(q.ganM), vuon_ra_m: Math.round(q.xaM), nhiet_du_C_ha: +q.nhietDu.toFixed(3), do_duc_trong: q.phuTrong === q.phuTrong ? +q.phuTrong.toFixed(3) : "", do_duc_vanh: q.phuVanh === q.phuVanh ? +q.phuVanh.toFixed(3) : "", vi_do: +q.lat.toFixed(6), kinh_do: +q.lon.toFixed(6)})));
    download(nbTenTep("luong") + ".csv", CORE.toCSV(rows, ["ngay", "mua", "dau", "dien_tich_ha", "dT_tb", "dT_cuc", "cach_bo_m", "vuon_ra_m", "nhiet_du_C_ha", "do_duc_trong", "do_duc_vanh", "vi_do", "kinh_do"]), "text/csv"); return; }
  if (k === "geo") { const fs = []; const g = K.g, Ld = NHC.diemNghi(K.C, K.H, K.w, K.h, {dBo: K.dBo, minPx: 1}).L;
    K.dn.forEach(q => { const m = new Uint8Array(K.N); for (let i = 0; i < K.N; i++) if (Ld[i] === q.id) m[i] = 1;
      const pr = {stt: q.stt, loai: NHC.LOP[q.lop].ma, ten_loai: nbTenLop(q.lop), dien_tich_ha: +q.ha.toFixed(3), tan_suat_am: +q.fW.toFixed(3), tan_suat_lanh: +q.fC.toFixed(3), dT_mua_nong: q.tbN === q.tbN ? +q.tbN.toFixed(3) : null, dT_mua_lanh: q.tbL === q.tbL ? +q.tbL.toFixed(3) : null};
      CORE.vectorize(m, g, 0.5).forEach(pg => fs.push({type: "Feature", geometry: {type: "Polygon", coordinates: pg}, properties: pr}));
      fs.push({type: "Feature", geometry: {type: "Point", coordinates: [+q.lon.toFixed(6), +q.lat.toFixed(6)]}, properties: Object.assign({diem_nguon: 1}, pr)}); });
    download(nbTenTep("diem_nghi") + ".geojson", JSON.stringify({type: "FeatureCollection", features: fs}), "application/geo+json"); return; }
  if (k === "tif") { const D = nbDuLieuLop(K, NB.o.lop); if (!D) return; v28TifSo(nbTenTep(NB.o.lop), K.g, [D.v instanceof Float32Array ? D.v : Float32Array.from(D.v, x => (x ? x : NaN))]); }
}

/* ---------------- báo cáo tổng hợp ---------------- */
var BC_THEM = typeof BC_THEM !== "undefined" ? BC_THEM : [];
BC_THEM.push(async H => {
  const K = NB.kq; if (!K) return null; let h = nbNhanDinhHTML(K);
  if (K.dn.length) h += H.tab(T("Các điểm nghi (điểm nguồn là ô gần bờ nhất)."), `<table><tr><th>#</th><th>${T("Loại")}</th><th>${T("Diện tích")}</th><th>${T("ΔT mùa nóng")}</th><th>${T("ΔT mùa lạnh")}</th><th>${T("Tần suất ấm")}</th><th>${T("Toạ độ")}</th></tr>` +
    K.dn.slice(0, 30).map(q => `<tr><td>${q.stt}</td><td>${esc(nbTenLop(q.lop))}</td><td>${nbSo(q.ha, 1)} ha</td><td>${nbSo(q.tbN, 1)}</td><td>${nbSo(q.tbL, 1)}</td><td>${Math.round(100 * q.fW)} %</td><td>${nbLL(q.lat, q.lon)}</td></tr>`).join("") + "</table>");
  h += H.svg(nbSvgChuoi(K), T("Nhiệt độ mặt nước và độ đục trung vị theo cảnh."));
  if (H.fig && H.anh) { for (const [k, cap] of [["phanloai", "Điểm nghi: đỏ xả ấm thường xuyên, lam nghi nước ngầm, tím lạnh thường xuyên, vàng đổi dấu kèm nước đục."], ["fW", "Tần suất dị thường ấm qua các cảnh."]]) {
    const D = nbDuLieuLop(K, k); if (D) h += H.fig(await H.anh(nbCanvas(K, D)), T(cap), "bd"); } }
  return {t: T("Nhiệt và nước ven biển"), h};
});

/* ---------------- dựng bảng và nút ---------------- */
function nbNhanNut() { const b = nb$("bNB"); if (!b) return; b.querySelector("span").textContent = T("Nhiệt, nước");
  b.title = T("Nhiệt và nước ven biển: dò dòng nước thải ấm, nước ngầm thoát ra biển, sự kiện nhiệt đột xuất từ băng nhiệt Landsat; độ đục, độ trong, màu nước"); }
(function nbTao() {
  const st = document.createElement("style");
  st.textContent = `#nbP{width:540px}#nbP .vg-dau{flex-wrap:wrap;row-gap:2px}#nbTT{order:9;flex:1 0 100%;font-size:11px}#nbTT:empty{display:none}
    #nbTien{order:10;flex:1 0 100%;height:3px;background:#dfe5ec;border-radius:2px;overflow:hidden;margin:1px 0 0}#nbTien i{display:block;height:100%;width:0;background:#d7301f;transition:width .2s}
    #nbP .nb-o{display:grid;grid-template-columns:auto 1fr;gap:4px 8px;align-items:center;margin:6px 0;font-size:12px}#nbP .vg-tab button.on{background:var(--ac);color:#fff}
    #nbP table.nb-tb{border-collapse:collapse;margin:4px 0;font-size:11px}#nbP table.nb-tb td,#nbP table.nb-tb th{border-bottom:1px solid #eef0f3;padding:2px 4px}#nbP .so{text-align:right;font-variant-numeric:tabular-nums}
    #nbP tr[data-nbd],#nbP tr[data-nbc],#nbP tr[data-nbs]{cursor:pointer}#nbP tr.nb-chon td{background:#fef6e7}.nb-sw{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}
    #nbP svg{width:100%;height:auto;border:1px solid #eaecf0;border-radius:6px;background:#fbfcfd;margin:3px 0}#nbP .leg{display:flex;flex-wrap:wrap;gap:3px 10px;font-size:11px;margin:3px 0}
    #nbP .leg i{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-2px;margin-right:3px;border:1px solid rgba(0,0,0,.2)}#nbP .leg i.ramp{width:110px;height:10px}${typeof GS_CSS_KL === "string" ? GS_CSS_KL : ""}`;
  document.head.appendChild(st);
  (document.getElementById("map") || document.body).insertAdjacentHTML("beforeend", `<div id="nbP" class="pn27" hidden data-noi18n></div>`);
  const gs = document.getElementById("bA2B") || document.getElementById("bGS");        // sau «Giám sát» và «Ảnh → bản đồ»
  if (gs && !document.getElementById("bNB")) gs.insertAdjacentHTML("afterend", `<button id="bNB" type="button" data-noi18n><svg class="ic" aria-hidden="true"><use href="#ic-nhiet"/></svg><span></span></button>`);
  const b = document.getElementById("bNB"); if (b) { b.onclick = () => nbMo(); nbNhanNut(); }
})();
const _setLang334 = setLang;
setLang = function (l) { _setLang334(l); nbNhanNut(); if (nb$("nbP") && !nb$("nbP").hidden) { nbVe(); nbVeLop(); } };
