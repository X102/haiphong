// Bản 3.27: «Ảnh → bản đồ» (bảng #a2bP, lõi anh2bd_core.js) và cửa sổ vừa màn hình điện thoại.
// Ảnh nền giả: xbO trả ô rỗng, getImageData của khung ghép trả cảnh tổng hợp có đáp án (cùng bố cục với tests/t_anh2bd_core.py:
// 4 nhà chữ nhật + 1 nhà xoay 20°, lõi lẫn màu đường trong mái sáng, 6 tán cây, cây trong bóng, bóng nhà trên mặt đường, nhiễu σ = 5).
// Kiểm: nút trong nhóm Phân tích, bảng, khung ảnh theo mức phóng (toạ độ, cỡ điểm ảnh), số ô ảnh đã đọc; cả quy trình qua giao diện:
// độ chính xác từng lớp, thống kê có diện tích ha, ảnh từng bước, lớp phủ đúng khung, đa giác trên bản đồ, lấy mẫu màu khi nhấp,
// số hoá tay nhà (pm:create) và nhà OSM chạy lại từ bước 9, cắt theo ranh giới xã; xuất GeoJSON, GeoTIFF, CSV, PNG; tham số lưu và
// về mặc định; dừng giữa chừng; báo lỗi khung quá lớn, ảnh nền không đọc được điểm ảnh, chưa chọn tệp; ảnh tải lên không toạ độ;
// điện thoại: CSS trong @media, tấm dưới tự thu khi mở bảng nổi và trả lại khi đóng; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
function canh(W, H) {                                   // cảnh tổng hợp W × H (đối tượng nằm trong 640 × 420 góc trên trái) và đáp án
  const N = W * H, c = new Float32Array(N * 3), tr = new Uint8Array(N), core = new Uint8Array(N), tsh = new Uint8Array(N), sh = new Uint8Array(N);
  const dat = (i, q) => { c[i * 3] = q[0]; c[i * 3 + 1] = q[1]; c[i * 3 + 2] = q[2]; };
  for (let i = 0; i < N; i++) dat(i, [122, 124, 100]);
  const trong = (x, y, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) s = !s; } return s; };
  const da = (P, q, k) => { const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      const vao = trong(x, y, P) || trong(x + 0.5, y + 0.5, P) || P.some((a, i) => { const b = P[(i + 1) % P.length]; return (a[0] === b[0] && x === a[0] && y >= Math.min(a[1], b[1]) && y <= Math.max(a[1], b[1])) || (a[1] === b[1] && y === a[1] && x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0])); });
      if (vao && x >= 0 && y >= 0 && x < W && y < H) { dat(y * W + x, q); tr[y * W + x] = k; } } };
  const hcn = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  da(hcn(40, 40, 160, 120), [182, 106, 85], 1); da(hcn(200, 50, 300, 130), [170, 98, 80], 1); da(hcn(350, 40, 470, 110), [70, 110, 190], 2); da(hcn(60, 200, 220, 330), [218, 229, 190], 3);
  const g = 20 * Math.PI / 180, R = [[-60, -35], [60, -35], [60, 35], [-60, 35]].map(([u, v]) => [Math.round(520 + u * Math.cos(g) - v * Math.sin(g)), Math.round(300 + u * Math.sin(g) + v * Math.cos(g))]);
  da(R, [180, 104, 86], 1);
  for (let y = 240; y <= 290; y++) for (let x = 110; x <= 170; x++) { dat(y * W + x, [118, 122, 98]); core[y * W + x] = 1; }
  const tron = [[320, 230, 38], [360, 260, 30], [420, 200, 34], [290, 360, 30], [600, 80, 30], [560, 170, 26]];
  for (let y = 0; y < Math.min(H, 420); y++) for (let x = 0; x < Math.min(W, 640); x++) { const i = y * W + x; if (tr[i]) continue;
    if (tron.some(([a, b, r]) => (x - a) ** 2 + (y - b) ** 2 <= r * r)) { tr[i] = 4; dat(i, [24, 40, 20]); if ((x - 360) ** 2 + (y - 268) ** 2 <= 18 * 18) { tsh[i] = 1; dat(i, [14, 22, 12]); } } }
  for (const [x0, y0, x1, y1] of [[160, 50, 180, 128], [470, 48, 488, 118]]) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (!tr[i]) { sh[i] = 1; dat(i, [30, 32, 28]); } }
  let s = 12345; const u = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296) || 1e-9;
  const d = new Uint8ClampedArray(N * 4);
  for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const z = Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()); d[i * 4 + k] = Math.round(c[i * 3 + k] + 5 * z); }
  for (let i = 0; i < N; i++) d[i * 4 + 3] = 255;
  return {d, tr, core, tsh, sh};
}
(async () => {
  const {w, $, E, sleep, key, until, errs, blobs, docBlob} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.27", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  E("setYear(2025)"); key("o"); await sleep(50); await until(() => E("VG.xa && VG.xa.length") === 2, 5000, "ranh giới xã"); key("o"); await sleep(20);
  // ảnh nền giả: ô rỗng; getImageData của khung đúng cỡ trả cảnh tổng hợp
  const g0 = w.HTMLCanvasElement.prototype.getContext;
  w.HTMLCanvasElement.prototype.getContext = function (...a) { const c = g0.apply(this, a);
    return new Proxy(c, {get(t, k) { if (k === "getImageData") return (x, y, aw, ah) => { const I = w.__IMG; if (I && aw === I.w && ah === I.h) return {data: I.d};
      const dd = new Uint8ClampedArray(aw * ah * 4); if (w.__FULL) for (let i = 3; i < dd.length; i += 4) dd[i] = 255; return {data: dd}; }; return t[k]; }, set(t, k, v) { t[k] = v; return true; }}); };
  E(`window.__xbO = 0; xbO = async () => { __xbO++; return window.__oNull ? null : {}; }; window.__dl = []; { const _d = download; download = (n, t, ty) => { __dl.push(n); _d(n, t, ty); }; } 0`);
  const b = $("bA2B");
  ok(!!b && b.previousElementSibling && b.previousElementSibling.id === "bGS" && /Ảnh → bản đồ/.test(b.textContent), "nút «Ảnh → bản đồ» trong nhóm Phân tích, sau «Giám sát»");
  E(`map.setView(map.getCenter(), 16, {animate: false}); 0`); await sleep(30);
  b.click(); await sleep(30);
  const P = $("a2bP");
  ok(!P.hidden && $("a2bVung").options.length >= 3 && [...$("a2bVung").options].some(o => /^xa:/.test(o.value)) && [...$("a2bNen").options].map(o => o.value).join() === "nen,now,wb,tep" && $("a2bKQ").hidden,
     "bảng mở: chọn vùng (khung nhìn, vùng, xã), ảnh nền (đang xem, Esri mới nhất, Wayback, tải lên); chưa có kết quả thì chưa có ô chọn bước");
  const chon = (id, v) => { const e = $(id); if (e.type === "checkbox") e.checked = v; else e.value = v; e.dispatchEvent(new w.Event("change")); };
  chon("a2bZ", "16");
  const K = E(`a2bKhung(tgNhinBB(), 16)`), bb = E(`tgNhinBB()`);
  ok(Math.abs(K.res - 2.388657) < 1e-5 && Math.abs(K.w - (bb[2] - bb[0]) / K.res) <= 2 && Math.abs(K.h - (bb[3] - bb[1]) / K.res) <= 2 && K.x0 <= bb[0] + 1e-6 && K.y1 >= bb[3] - 1e-6 && K.x0 + K.w * K.res >= bb[2] - 1e-6,
     `khung mức 16: ${K.w} × ${K.h} điểm ảnh, ${K.res.toFixed(3)} m/điểm ảnh (Web Mercator), phủ trọn khung nhìn`);
  ok(/mức 16: \d+ × \d+ điểm ảnh, [\d.]+ m\/điểm ảnh/.test($("a2bCo").textContent), "dòng cỡ ảnh: " + $("a2bCo").textContent);
  chon("a2bZ", "auto"); ok(E(`a2bZ(tgNhinBB())`) === 17 || E(`(k => k.w * k.h)(a2bKhung(tgNhinBB(), a2bZ(tgNhinBB())))`) <= 2.6e6, "mức tự chọn: lớn nhất mà khung ≤ 2,6 triệu điểm ảnh (" + E(`a2bZ(tgNhinBB())`) + ")");
  chon("a2bZ", "16");
  // cảnh có đáp án đúng cỡ khung
  const C = canh(K.w, K.h); w.__IMG = {w: K.w, h: K.h, d: C.d};
  E(`A2BU.ts = {slic: {k: 900}}; A2BU.o.coGian = false; a2bLuu(); 0`);   // bài thử chính: tham số theo điểm ảnh như tài liệu (không co)
  const nO = (Math.floor((K.px0 + K.w - 1) / 256) - Math.floor(K.px0 / 256) + 1) * (Math.floor((K.py0 + K.h - 1) / 256) - Math.floor(K.py0 / 256) + 1);
  $("a2bChayB").click(); await sleep(20);
  ok($("a2bChayB").disabled && !$("a2bDungB").hidden, "đang chạy: nút chạy khoá, nút Dừng hiện");
  await until(() => E("!!A2BU.S && !A2BU.chay"), 60000, "chạy xong");
  const S = () => E("A2BU.S");
  ok(E("__xbO") === nO && E("A2BU.anh.g.res") === K.res && E("A2BU.anh.w") === K.w && /Esri|ảnh nền|Ảnh/.test(E("A2BU.anh.nguon")), `ghép đủ ${nO} ô ảnh của mức 16; ảnh có toạ độ, nguồn «${E("A2BU.anh.nguon")}»`);
  ok(/xong: \d+ × \d+ điểm ảnh/.test($("a2bTT").textContent), "trạng thái: " + $("a2bTT").textContent);
  // độ chính xác từng lớp trong lõi (bỏ dải biên 3 px)
  const lop = E("A2BU.S.lop"), W = K.w, H = K.h, exp = Uint8Array.from(C.tr);
  for (let i = 0; i < W * H; i++) if (C.core[i]) exp[i] = 3;
  const acc = {}, ten = ["đường", "mái đỏ", "mái xanh", "mái sáng + lõi lấp", "cây"];
  for (let k = 0; k < 5; k++) { let n = 0, d = 0;
    for (let y = 3; y < Math.min(H, 423) - 3; y += 2) for (let x = 3; x < Math.min(W, 643) - 3; x += 2) { const i = y * W + x; if (exp[i] !== k) continue;
      let deu = true; for (let dy = -3; dy <= 3 && deu; dy++) for (let dx = -3; dx <= 3; dx++) if (exp[i + dy * W + dx] !== k) { deu = false; break; }
      if (!deu) continue; n++; if (lop[i] === k) d++; }
    acc[ten[k]] = d / Math.max(1, n); }
  ok(Object.values(acc).every(v => v > 0.9), "độ chính xác từng lớp qua giao diện: " + Object.entries(acc).map(([k, v]) => `${k} ${(100 * v).toFixed(1)} %`).join(", "));
  let tC = 0, tN = 0, sD = 0, sN = 0; for (let i = 0; i < W * H; i++) { if (C.tsh[i]) { tN++; if (lop[i] === 4) tC++; } if (C.sh[i]) { sN++; if (lop[i] === 0) sD++; } }
  ok(tC > 0.85 * tN && sD > 0.85 * sN, `cây trong bóng → cây ${tC}/${tN}, bóng nhà trên đường → đường ${sD}/${sN}`);
  const tk = E("A2BU.S.tk"), k2 = E("a2bPx2(A2BU.S)");
  ok(Math.abs(tk.ti.reduce((a, v) => a + v, 0) - 1) < 1e-9 && k2 > 1 && k2 < 6 && $("a2bGiai").querySelectorAll("table.a2b-tk tr").length === 6 && /ha/.test($("a2bGiai").textContent),
     `thống kê 5 lớp có cột ha (điểm ảnh ${Math.sqrt(k2).toFixed(2)} m sau khi nhân cos φ)`);
  ok(/siêu điểm ảnh/.test($("a2bTom").textContent) && E("A2BU.S.dg.khoi.length") === 5 && E("A2BU.S.dg.khoi.filter(d => d.kieu === 'hcn').length") >= 4,
     `tóm tắt và đa giác hoá: ${E("A2BU.S.dg.khoi.length")} khối nhà, ${E("A2BU.S.dg.khoi.filter(d => d.kieu === 'hcn').length")} hình chữ nhật, ${E("A2BU.S.nSeg")} siêu điểm ảnh, ${E("A2BU.S.nLo")} lỗ được lấp`);
  // các bước
  const buoc = [...$("a2bBuoc").options].map(o => o.value); let duBuoc = true;
  for (const k of buoc) { chon("a2bBuoc", k); await sleep(5); const c = E("A2BU.cv[A2BU.o.buoc]"); if (!c || !c.width) duBuoc = false;
    if (k === "1" && $("a2bGiai").querySelectorAll(".a2b-mau > div").length !== 10) duBuoc = false;
    if (k === "4" && $("a2bGiai").querySelectorAll(".leg span").length !== 7) duBuoc = false; }
  ok(buoc.length === 15 && duBuoc, "15 ảnh bước (0 … 11) vẽ được; K-means 10 ô màu; chú giải 7 lớp trung gian ở bước 4");
  chon("a2bBuoc", "11");
  const bo = E("A2BU.lop && A2BU.lop.getBounds()"), bk = E("a2bBounds(A2BU.S.g)");
  ok(!!bo && Math.abs(bo.getSouth() - bk[0][0]) < 1e-9 && Math.abs(bo.getEast() - bk[1][1]) < 1e-9 && E("A2BU.lop.options.opacity") === E("A2BU.o.mo"), "lớp phủ lên bản đồ đúng khung ảnh");
  $("a2bMo").value = "0.4"; $("a2bMo").dispatchEvent(new w.Event("input")); ok(E("A2BU.lop.options.opacity") === 0.4, "thanh trượt đổi độ đục lớp phủ");
  chon("a2bVec", true); const nF = E("A2BU.vecLop && A2BU.vecLop.getLayers().length"), nD = E("A2BU.S.dg.khoi.length + A2BU.S.dg.mai[1].length + A2BU.S.dg.mai[2].length");
  ok(nF === nD && nF >= 9, `đa giác trên bản đồ: ${nF} (khối nhà, mái đỏ, mái xanh)`);
  // lấy mẫu màu khi nhấp
  const ll = (px, py) => E(`(q => L.latLng(q[1], q[0]))(CORE.m2ll(A2BU.S.g.x0 + ${px} * A2BU.S.g.res, A2BU.S.g.y1 - ${py} * A2BU.S.g.res))`);
  chon("a2bMau", true); E(`map.fire("click", {latlng: ${JSON.stringify(ll(100.5, 80.5))}}); 0`); await sleep(10);
  ok(/mái đỏ/.test($("a2bMauKQ").textContent) && /x 100, y 80/.test($("a2bMauKQ").textContent), "lấy mẫu màu tại mái đỏ: " + $("a2bMauKQ").textContent);
  E(`map.fire("click", {latlng: L.latLng(0, 0)}); 0`); ok(/ngoài ảnh/.test($("a2bMauKQ").textContent), "nhấp ngoài ảnh: báo điểm nằm ngoài ảnh"); chon("a2bMau", false);
  // số hoá tay một nhà ở mặt đường -> chạy lại từ bước 9
  const S0 = E("A2BU.S"), lo0 = E("A2BU.S.nSeg");
  E(`a2bVeNha(); 0`); ok(E("A2BU.ve") === true, "bật vẽ đa giác nhà (Geoman)");
  const vong = [[380, 330], [460, 330], [460, 400], [380, 400]].map(([x, y]) => ll(x, y));
  w.__V = vong; E(`map.fire("pm:create", {layer: L.polygon(__V)}); 0`);
  await sleep(20); await until(() => !E("A2BU.chay") && E("A2BU.S.nTay") === 1, 30000, "chạy lại sau số hoá tay");
  const dtT = E("A2BU.S.dtTay");
  ok(E("A2BU.nha.length") === 1 && Math.abs(dtT - 80 * 70) < 0.06 * 80 * 70 && E("A2BU.S") === S0 && E("A2BU.S.nSeg") === lo0 && E("A2BU.S.dg.khoi.length") === 6 && /1 nhà số hoá tay/.test($("a2bSoNha").textContent),
     `số hoá tay: thêm ${dtT} điểm ảnh (đa giác 80 × 70), chạy lại từ bước 9 (giữ siêu điểm ảnh), 6 khối nhà; lớp đa giác tay trên bản đồ: ${!!E("A2BU.nhaLop")}`);
  // nhà OpenStreetMap
  E(`a2bOSMNha = async () => [[${JSON.stringify([[40, 360], [130, 360], [130, 410], [40, 410], [40, 360]].map(([x, y]) => E(`CORE.m2ll(A2BU.S.g.x0 + ${x} * A2BU.S.g.res, A2BU.S.g.y1 - ${y} * A2BU.S.g.res)`)))}]]; 0`);
  chon("a2bOSM", true); await sleep(20); await until(() => !E("A2BU.chay") && E("A2BU.S.nOSM") === 1, 30000, "chạy lại với nhà OSM");
  ok(E("A2BU.S.dtTay") > dtT + 0.9 * 90 * 50 && E("A2BU.S.dg.khoi.length") === 7, `nhà OSM làm khung: thêm ${E("A2BU.S.dtTay") - dtT} điểm ảnh, 7 khối nhà`);
  chon("a2bOSM", false); await sleep(20); await until(() => !E("A2BU.chay") && E("A2BU.S.nOSM") === 0, 30000, "bỏ nhà OSM");
  // xuất
  const nb = blobs.length;
  $("a2bXGeo").click(); await sleep(10);
  const gj = JSON.parse(await docBlob(blobs[blobs.length - 1])), lops = new Set(gj.features.map(f => f.properties.lop));
  ok(["khoi_nha", "mai_do", "mai_xanh", "tan_cay"].every(k => lops.has(k)) && gj.features.every(f => f.geometry.type === "Polygon") && gj.features.filter(f => f.properties.lop === "khoi_nha").every(f => f.properties.dien_tich_m2 > 0 && f.properties.so_dinh >= 4)
     && /^anh_thanh_ban_do_.*_da_giac_.*\.geojson$/.test(E("__dl[__dl.length - 1]")), `GeoJSON: ${gj.features.length} đa giác (${[...lops].join(", ")}), có diện tích m², số đỉnh; tệp ${E("__dl[__dl.length - 1]")}`);
  $("a2bXTif").click(); await sleep(10);
  const tb = blobs[blobs.length - 1], tif = await new Promise(r => { const fr = new w.FileReader(); fr.onload = () => r(new Uint8Array(fr.result)); fr.readAsArrayBuffer(tb); });
  ok(tif[0] === 0x49 && tif[1] === 0x49 && tif[2] === 42 && tb.size > K.w * K.h && /phan_loai.*\.tif$/.test(E("__dl[__dl.length - 1]")), `GeoTIFF phân loại (bảng màu, nodata 255): ${tb.size} byte`);
  $("a2bXCsv").click(); await sleep(10);
  const csv = await docBlob(blobs[blobs.length - 1]), hang = csv.replace(/^﻿/, "").trim().split(/\r?\n/);
  ok(hang.length === 6 && /ma,lop,ten,so_diem_anh,ti_le_pct,dien_tich_ha/.test(hang[0]) && /^4,cay,/.test(hang[5]), "CSV thống kê: 5 lớp, có diện tích ha");
  $("a2bXPng").click(); await until(() => blobs.length >= nb + 4, 10000, "xuất PNG");
  ok(blobs.length >= nb + 4 && /ban_do.*\.png$/.test(E("__dl[__dl.length - 1]")), "bản đồ PNG (tiêu đề, chú giải, thống kê, mũi tên bắc, thước tỉ lệ)");
  // tham số
  const inp = P.querySelector('[data-ts="cay.v"]'); inp.value = "140"; inp.dispatchEvent(new w.Event("change"));
  ok(JSON.parse(w.localStorage.getItem("laymau_hp_a2b_ts_v1")).cay.v === 140 && E("A2B.tron(A2BU.ts).cay.v") === 140 && E("A2B.tron(A2BU.ts).cay.h0") === 35, "đổi tham số: lưu, trộn với mặc định");
  $("a2bMacB").click(); ok(P.querySelector('[data-ts="cay.v"]').value === "150" && JSON.stringify(E("A2BU.ts")) === "{}", "về tham số mặc định");
  E(`A2BU.ts = {slic: {k: 900}}; 0`);
  // co tham số theo cỡ điểm ảnh
  const co = E(`(() => { const o = a2bCoGian({}, 0.5, 1e6); return {mo: o.mo, k: o.slic.k, cs: o.bong2.cs, d: o.mai.dong, m: o.mai.mo, dt: o.mai.dt, lo: o.khoi.lo, s: o.cay2.sigma, b: o.kyHieu.buoc}; })()`);
  ok(co.mo === 3 && co.k === Math.round(1e6 / Math.pow(Math.sqrt(2163 * 1328 / 9000) * 0.5, 2)) && co.cs === 15 && co.d === 3 && co.m === 3 && co.dt === 150 && co.lo === 2250 && co.s === 2 && co.b === 23,
     "co tham số f = 0,5: cửa sổ Gauss 3, SLIC giữ cỡ siêu điểm ảnh (k = " + co.k + "), cửa sổ gán bóng 15, đóng/mở 3, diện tích × 0,25, σ và bước ký hiệu × 0,5");
  chon("a2bCoGian", true); ok(E("A2BU.o.coGian") === true && Math.abs(E("a2bHeSo(A2BU.anh)") - 0.2) < 1e-9 && E("(A2BU.o.coGian = false, a2bHeSo(A2BU.anh))") === null && E("(A2BU.o.coGian = true, a2bHeSo({g: null}))") === null,
     "hệ số cỡ: ảnh mức 16 (2,2 m) chặn ở 0,2; tắt tuỳ chọn hoặc ảnh không toạ độ thì không co"); chon("a2bCoGian", false);
  // dừng giữa chừng
  const S1 = E("A2BU.S"); $("a2bChayB").click(); await sleep(5); $("a2bDungB").click(); await sleep(60);
  ok(/đã dừng/.test($("a2bTT").textContent) && !E("A2BU.chay") && E("A2BU.S") === S1 && $("a2bDungB").hidden, "dừng giữa chừng: giữ kết quả cũ");
  // cắt theo ranh giới xã
  const xa = [...$("a2bVung").options].find(o => /^xa:/.test(o.value));
  w.__IMG = null; w.__FULL = true; chon("a2bVung", xa.value); chon("a2bZ", "auto");
  const I2 = await E(`a2bLayAnh(A2BU.tok)`); let vIn = 0; for (let i = 0; i < I2.vung.length; i++) vIn += I2.vung[i];
  const dtXa = E(`(V => CORE.geodesicArea(V.mp))(tgVung(A2BU.o.vung))`), dtM = vIn * Math.pow(I2.g.res * Math.cos(I2.lat * Math.PI / 180), 2);
  ok(I2.z >= 13 && I2.w * I2.h <= 2.6e6 && vIn > 0 && vIn < I2.vung.length && Math.abs(dtM - dtXa) / dtXa < 0.03, `cắt theo ranh giới xã: mặt nạ ${(dtM / 1e4).toFixed(1)} ha so với ${(dtXa / 1e4).toFixed(1)} ha của xã (mức ${I2.z}, ${I2.w} × ${I2.h})`);
  // báo lỗi
  chon("a2bVung", "nhin"); E(`map.setView(map.getCenter(), 13, {animate: false}); 0`); chon("a2bZ", "19");
  $("a2bChayB").click(); await sleep(20); await until(() => !E("A2BU.chay"), 5000, "lỗi khung lớn");
  ok(/vượt sức bộ nhớ máy này/.test($("a2bTT").textContent) && /chọn mức \d+/.test($("a2bTT").textContent), "khung vượt sức bộ nhớ (3.28.1: khung lớn hơn được chia phần): " + $("a2bTT").textContent.slice(0, 120));
  E(`map.setView(map.getCenter(), 16, {animate: false}); window.__oNull = true; 0`); chon("a2bZ", "16"); $("a2bLayB").click(); await sleep(20); await until(() => !E("A2BU.chay"), 5000, "lỗi ô ảnh");
  ok(/không đọc được ô ảnh nào/.test($("a2bTT").textContent), "ảnh nền không cho đọc điểm ảnh: báo chọn Esri hoặc Wayback"); E(`window.__oNull = false; 0`);
  chon("a2bNen", "tep"); ok(!P.querySelector('[data-a2b="tep"]').hidden && P.querySelector('[data-a2b="z"]').hidden, "chọn tải ảnh lên: hiện ô tệp, ẩn mức phóng");
  $("a2bChayB").click(); await sleep(20); await until(() => !E("A2BU.chay"), 5000, "lỗi chưa chọn tệp");
  ok(/chưa chọn tệp ảnh/.test($("a2bTT").textContent), "chưa chọn tệp: báo lỗi");
  // ảnh tải lên không toạ độ
  const C2 = canh(640, 420); w.__T = {d: C2.d};
  E(`A2BU.tep = {rgba: __T.d, w: 640, h: 420, g: null, vung: null, nguon: "anh.png", ten: "anh.png"}; 0`);
  $("a2bChayB").click(); await sleep(20); await until(() => E("!!A2BU.S && !A2BU.chay && A2BU.S.w === 640"), 60000, "chạy ảnh tải lên");
  ok(E("A2BU.S.g") === null && $("a2bXGeo").disabled && $("a2bXTif").disabled && !$("a2bXCsv").disabled && !/ha/.test($("a2bGiai").querySelector("tr").textContent) && !E("A2BU.lop"),
     "ảnh tải lên không toạ độ: chỉ tỉ lệ %, không phủ bản đồ, GeoJSON/GeoTIFF khoá, PNG và CSV vẫn xuất");
  chon("a2bNen", "now");
  // điện thoại
  const css = [...w.document.querySelectorAll("style")].map(s => s.textContent).join("\n");
  ok(/@media \(max-width: 760px\)\{\s*:is\(\.pn27,#cdP,#s2oP,#xgP,#osmP,#ngP,#plP,#tkP\)\{left:4px!important;right:4px!important/.test(css) && /dialog\{width:calc\(100vw - 10px\)!important/.test(css) && /minmax\(64px,38%\)/.test(css),
     "CSS điện thoại: bảng nổi và hộp thoại rộng vừa màn hình, lưới hai cột co, ô chọn và bảng không tràn");
  b.click(); await sleep(10); ok(P.hidden && !E("A2BU.lop") && !E("A2BU.vecLop") && !E("A2BU.nhaLop"), "đóng bảng: gỡ lớp phủ, đa giác, nhà số hoá khỏi bản đồ");
  E(`window.__sh = []; isMobile = () => true; { const _s = sheet; sheet = s => { __sh.push(s); _s(s); }; } document.body.dataset.sheet = "mid"; 0`);
  b.click(); await sleep(30);
  ok(E("__sh.join()") === "min" && w.document.body.dataset.sheet === "min", "điện thoại: mở bảng nổi thì tấm dưới thu về mức thấp nhất");
  $("a2bDong").click(); await sleep(30);
  ok(E("__sh.join()") === "min,mid" && w.document.body.dataset.sheet === "mid", "đóng hết bảng nổi: trả tấm dưới về mức cũ");
  b.click(); await sleep(20); E(`sheet("max")`); $("a2bDong").click(); await sleep(30);
  ok(w.document.body.dataset.sheet === "max", "người dùng tự kéo tấm dưới khi bảng mở: đóng bảng không đổi lại");
  E(`isMobile = () => false; document.body.dataset.sheet = "mid"; 0`);
  // tiếng Nga
  b.click(); await sleep(10); E(`setLang("ru")`); await sleep(20);
  ok(/Снимок → карта/.test(b.textContent) && /От космического снимка к карте/.test(P.querySelector(".vg-dau b").textContent) && /Цветовые правила/.test($("a2bChayB").textContent) && /Получить снимок/.test($("a2bLayB").textContent)
     && [...$("a2bNen").options].some(o => /Esri, последний выпуск/.test(o.textContent)) && /Кроны деревьев/.test($("a2bGiai").textContent) && /(3\.27)/.test(E(`I18N.ru.__html.helpBody`)),
     "tiếng Nga: nút, bảng, ảnh nền, chú giải, trợ giúp");
  E(`setLang("vi")`);
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
