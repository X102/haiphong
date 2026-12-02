// Bản 3.29: «Ảnh → bản đồ»: 📷 lấy ảnh riêng, ▶ chạy luật màu riêng; mô hình EdgeTAM và số hoá tay dùng ngay sau khi lấy ảnh;
// khối «Lớp và kết quả»: lưu kết quả vào IndexedDB (fake-indexeddb), hiện trên bản đồ, đổi tên, đến khung, mở lại để sửa (tái lập đúng thống kê),
// lưu thay đổi, lưu thành bản mới, kết quả mới, tự lưu khi lấy ảnh khung khác, so sánh (bảng, chênh lệch, CSV), GeoJSON gộp và GeoJSON có siêu
// dữ liệu, xoá; mở trang lần hai: nạp lại kết quả và lớp đã bật; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang"), fs = require("fs");
const NM = process.env.NM || "/tmp/nt/node_modules", FDB = require(NM + "/fake-indexeddb");
const src = fs.readFileSync(__dirname + "/t_v327_dom.js", "utf8"), canh = new Function("return " + src.slice(src.indexOf("function canh("), src.indexOf("(async () =>")))();
const caiGia = (w, A) => {                                  // ảnh nền giả (cảnh tổng hợp), ô ảnh đếm được, tải xuống ghi lại, Worker mô hình giả
  const g0 = w.HTMLCanvasElement.prototype.getContext;
  w.HTMLCanvasElement.prototype.getContext = function (...a) { const c = g0.apply(this, a);
    return new Proxy(c, {get(t, k) { if (k === "getImageData") return (x, y, aw, ah) => { const I = w.__IMG; if (I && aw === I.w && ah === I.h) return {data: I.d}; return {data: new Uint8ClampedArray(aw * ah * 4)}; }; return t[k]; }, set(t, k, v) { t[k] = v; return true; }}); };
  A.E(`window.__xbO = 0; xbO = async () => { __xbO++; return {}; }; window.__dl = []; { const _d = download; download = (n, t, ty) => { __dl.push(n); _d(n, t, ty); }; } 0`);
};
(async () => {
  const idb = new FDB.IDBFactory(), caiIDB = w => { w.indexedDB = idb; w.IDBKeyRange = FDB.IDBKeyRange; };
  const A = moTrang({geoman: true, truoc: caiIDB}), {w, $, E, sleep, until, errs, blobs, docBlob} = A;
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.29", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  caiGia(w, A);
  E(`map.setView(map.getCenter(), 16, {animate: false}); 0`); await sleep(30);
  $("bA2B").click(); await sleep(30);
  const P = $("a2bP"), chon = (id, v) => { const e = $(id); if (e.type === "checkbox") e.checked = v; else e.value = v; e.dispatchEvent(new w.Event("change")); };
  ok(!!$("a2bLayB") && !!$("a2bChayB") && !$("a2bLaiB") && !!$("a2bLopW") && $("a2bLopW").contains($("a2bPhu")) && $("a2bLopW").contains($("mhHien")) && !!$("a2bkDS") && /chưa có kết quả nào/.test($("a2bkDS").textContent),
     "bảng có 📷 Lấy ảnh, ▶ Chạy luật màu (bỏ «Chạy lại»), khối «Lớp và kết quả» chứa các ô bật tắt lớp; chưa có kết quả đã lưu");
  chon("a2bZ", "16");
  const K = E(`a2bKhung(tgNhinBB(), 16)`), C = canh(K.w, K.h); w.__IMG = {w: K.w, h: K.h, d: C.d};
  E(`A2BU.ts = {slic: {k: 900}}; A2BU.o.coGian = false; a2bLuu(); 0`);
  const nO = (Math.floor((K.px0 + K.w - 1) / 256) - Math.floor(K.px0 / 256) + 1) * (Math.floor((K.py0 + K.h - 1) / 256) - Math.floor(K.py0 / 256) + 1);
  // 1. chỉ lấy ảnh
  $("a2bLayB").click(); await sleep(20); await until(() => E("!!A2BU.anh && !A2BU.chay"), 20000, "lấy ảnh");
  const dis = [...$("a2bBuoc").options].filter(o => o.disabled).map(o => o.value);
  ok(E("__xbO") === nO && !E("A2BU.S") && !$("a2bKQ").hidden && /Chưa chạy luật màu/.test($("a2bTom").textContent) && dis.length === 13 && !dis.includes("0") && !dis.includes("1"),
     `📷 chỉ lấy ảnh (${nO} ô): chưa chạy luật màu, phần kết quả hiện ảnh; bước 2 – 11 khoá cho tới khi chạy`);
  ok(!!E("A2BU.lop") && !!E("A2BU.khungLop") && /Ảnh đã lấy: \d+ × \d+ điểm ảnh, mức 16/.test($("a2bAnhTT").textContent) && $("a2bXPng").disabled && $("a2bXGeo").disabled && $("a2bVec").disabled,
     "ảnh gốc phủ lên bản đồ, có khung ảnh; dòng ảnh: " + $("a2bAnhTT").textContent.slice(0, 80));
  E(`A2BU.o.buoc = "4"; a2bXemTruoc(); 0`); ok(E("A2BU.cv['0'] && $('a2bCv').width") === K.w, "chọn bước chưa có khi chưa chạy: hiện ảnh gốc"); E(`A2BU.o.buoc = "11"; 0`);
  // 2. mô hình ngay sau khi lấy ảnh (Worker giả như t_v328_dom.js)
  { const tr = C.tr, nha = new Uint8Array(K.w * K.h); for (let i = 0; i < tr.length; i++) nha[i] = tr[i] >= 1 && tr[i] <= 3 ? 1 : 0; w.__NHAN = E("A2B").nhan(nha, K.w, K.h, true).L; }
  E(`mhTai = async (u, tien) => { if (tien) tien(10, 10); return {buf: new ArrayBuffer(8), tuMay: false}; };
     mhGoi = async (m) => { if (m.op === "init" || m.op === "giai") return {ok: true}; if (m.op === "enc") return {ok: true, ms: 5, nan: 0};
       if (m.op === "dec") { const o = MHU.cua, pred = new Float32Array(3 * 65536).fill(-4), L = window.__NHAN, W = A2BU.anh.w;
         let lab = 0, hop = null; if (m.box.length) hop = [m.box[0] * o.w / 1024 + o.x0, m.box[1] * o.h / 1024 + o.y0, m.box[2] * o.w / 1024 + o.x0, m.box[3] * o.h / 1024 + o.y0];
         else { const x = Math.floor(m.pts[0] * o.w / 1024 + o.x0), y = Math.floor(m.pts[1] * o.h / 1024 + o.y0); lab = L[y * W + x]; }
         for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const x = Math.floor((i + 0.5) * o.w / 256 + o.x0), y = Math.floor((j + 0.5) * o.h / 256 + o.y0);
           const v = hop ? (x >= hop[0] && x < hop[2] && y >= hop[1] && y < hop[3]) : (lab && L[y * W + x] === lab); if (v) pred[65536 + j * 256 + i] = 4; }
         return {ok: true, ms: 3, iou: lab || hop ? [0.4, 0.93, 0.6] : [0.3, 0.5, 0.4], pred}; } };
     MHU.tb = {simd: true, gpu: {f16: true, fallback: false, maxBuf: 2 ** 31, vendor: "intel"}, cores: 8, mobile: false}; MHU.o.chon = "tu"; MHU.o.dtMax = 1e6; 0`);
  await E("mhKeHoach()"); await E("mhNap()");
  const n1 = await E(`mhNhaTu({hop: [40, 40, 161, 121]})`); await sleep(20);
  ok(n1 && n1.lop === 1 && E("MHU.ds.length") === 1 && !E("A2BU.S") && !E("A2BU.chay") && !$("a2bXGeo").disabled && $("a2bMHSo").textContent === "1" && /chưa lưu/.test($("a2bkTT").textContent),
     "mô hình dùng ngay khi chỉ có ảnh: khung → 1 nhà mái đỏ; không phải chạy luật màu; GeoJSON mở khoá; trạng thái «chưa lưu»");
  await E("mhTuTach()");
  const moi = E("MHU.ds").slice(1);
  ok(moi.length === 4 && moi.every(n => n.nguon === "tu_dong") && !!E("A2BU.anh.maiNhanh") && !E("A2BU.S"), `tự tách nhà khi chưa chạy luật màu: gợi ý theo mặt nạ mái nhanh, thêm ${moi.length} nhà (mái ${moi.map(n => n.lop).join(", ")})`);
  // 3. số hoá tay khi chưa chạy luật màu
  const ll = (x, y) => E(`(q => L.latLng(q[1], q[0]))(CORE.m2ll(A2BU.anh.g.x0 + ${x} * A2BU.anh.g.res, A2BU.anh.g.y1 - ${y} * A2BU.anh.g.res))`);
  E(`a2bVeNha(); 0`); ok(E("A2BU.ve") === true, "số hoá tay bật được khi mới có ảnh");
  w.__V = [[380, 330], [460, 330], [460, 400], [380, 400]].map(([x, y]) => ll(x, y)); E(`map.fire("pm:create", {layer: L.polygon(__V)}); 0`); await sleep(20);
  ok(E("A2BU.nha.length") === 1 && !E("A2BU.S") && !E("A2BU.chay") && $("a2bTaySo").textContent === "1", "số hoá 1 nhà, không chạy luật màu");
  // GeoJSON khi chưa chạy luật màu: nhà + siêu dữ liệu
  $("a2bXGeo").click(); await sleep(10);
  let gj = JSON.parse(await docBlob(blobs[blobs.length - 1]));
  ok(gj.features.filter(f => f.properties.lop === "nha_mo_hinh").length === 5 && gj.features.filter(f => f.properties.lop === "nha_so_hoa_tay").length === 1 && gj.metadata && gj.metadata.phuong_phap.luat_mau === false
     && /EdgeTAM/.test(gj.metadata.mo_hinh.ten) && gj.metadata.anh.k.z === 16 && gj.metadata.anh_nen.kieu && gj.metadata.so_luong.nhaMH === 5, "GeoJSON chỉ có nhà (5 nhà mô hình, 1 nhà tay) kèm siêu dữ liệu: ảnh, nguồn, phương pháp, mô hình, số lượng");
  // 4. ▶ chạy luật màu trên đúng ảnh đã lấy
  const anh0 = E("A2BU.anh"); $("a2bChayB").click(); await sleep(20); await until(() => E("!!A2BU.S && !A2BU.chay"), 60000, "chạy luật màu");
  ok(E("__xbO") === nO && E("A2BU.anh") === anh0 && E("A2BU.S.nTay") === 1 && E("a2bNhaPx(A2BU.anh).length") === 6 && E("[...$('a2bBuoc').options].every(o => !o.disabled)") && /\d+ đa giác/.test($("a2bVecSo").textContent),
     "▶ chạy trên ảnh đã lấy (không tải lại ô ảnh), 6 nhà (mô hình + tay) vào khối nhà; mọi bước mở khoá");
  // 5. lưu kết quả
  const dbDoc = () => E(`new Promise(r => { const q = indexedDB.open("laymau_hp_a2b_kq"); q.onsuccess = () => { const t = q.result.transaction("kq").objectStore("kq").getAll(); t.onsuccess = () => { q.result.close(); r(t.result); }; }; })`);
  $("a2bkLuuB").click(); await until(() => E("A2BK.ds.length") === 1, 5000, "lưu");
  const id1 = E("A2BK.ds[0].id"); let db = await dbDoc();
  const r1 = db.find(r => r.id === id1);
  ok(db.length === 1 && r1 && r1.khung.k.z === 16 && r1.khung.w === K.w && r1.buoc.luat && r1.dem.nhaMH === 5 && r1.dem.nhaTay === 1 && r1.tk && Math.abs(r1.tk.ti.reduce((a, b) => a + b, 0) - 1) < 1e-4 && r1.fc.features.length === r1.dem.khoi + r1.dem.maiDo + r1.dem.maiXanh + 6
     && r1.thamSo.ts.slic.k === 900 && r1.nha.mh.length === 5 && E("A2BK.dang") === id1 && !E("A2BK.ban"), `lưu vào IndexedDB: khung, nguồn, tham số, thống kê, ${r1 && r1.fc.features.length} đối tượng, nhà để mở lại`);
  ok($("a2bkDS").querySelectorAll(".a2bk-h").length === 1 && $("a2bkDS").querySelector(".a2bk-h.dang") && /Lưu thay đổi/.test($("a2bkLuuB").textContent) && /đang mở/.test($("a2bkTT").textContent), "danh sách 1 kết quả, đang mở; nút đổi thành «Lưu thay đổi»");
  const hang = id => $("a2bkDS").querySelector(`.a2bk-h[data-id="${id}"]`), bam = (id, a) => hang(id).querySelector(`button[data-a="${a}"]`).click();
  // hiện trên bản đồ, đổi tên, đến khung
  const v1 = hang(id1).querySelector(".a2bk-v"); v1.checked = true; v1.dispatchEvent(new w.Event("change", {bubbles: true}));
  ok(!!E(`A2BK.lop["${id1}"]`) && E(`A2BK.lop["${id1}"].getLayers().length`) >= 2 && JSON.parse(w.localStorage.getItem("laymau_hp_a2bk_hien"))[id1] === 1, "kết quả đã lưu hiện trên bản đồ (khung + đối tượng), nhớ lựa chọn");
  w.prompt = () => "Phường thử · tham số gốc"; bam(id1, "ten"); await until(() => E("A2BK.ds[0].ten") === "Phường thử · tham số gốc", 3000, "đổi tên");
  db = await dbDoc(); ok(db[0].ten === "Phường thử · tham số gốc" && /Phường thử/.test(hang(id1).textContent), "đổi tên, ghi vào IndexedDB");
  E(`map.setView([20.9, 106.5], 13, {animate: false}); 0`); bam(id1, "den"); await sleep(20);
  ok(E(`map.getBounds().contains(L.latLng(${(r1.khung.bbLL[1] + r1.khung.bbLL[3]) / 2}, ${(r1.khung.bbLL[0] + r1.khung.bbLL[2]) / 2}))`), "🔍 đến khung ảnh của kết quả");
  E(`map.setView(map.getCenter(), 16, {animate: false}); 0`); await sleep(10);
  // 6. đổi tham số, chạy, lưu thành bản mới
  E(`A2BU.ts.mai = {dt: 8500}; a2bLuu(); 0`);   // bỏ các mái nhỏ hơn 8500 điểm ảnh: một mái đỏ, một mái xanh bị bỏ E(`map.fitBounds(${JSON.stringify([[r1.khung.bbLL[1], r1.khung.bbLL[0]], [r1.khung.bbLL[3], r1.khung.bbLL[2]]])}); 0`); await sleep(10);
  await E("a2bChay(3)"); await until(() => !E("A2BU.chay"), 60000, "chạy lại");
  ok(E("A2BK.ban") && /có thay đổi chưa lưu/.test($("a2bkTT").textContent), "chạy lại với tham số khác: kết quả đang mở có thay đổi chưa lưu");
  $("a2bkMoiB").click(); await until(() => E("A2BK.ds.length") === 2, 5000, "lưu bản mới");
  const id2 = E("A2BK.dang"); db = await dbDoc();
  ok(id2 !== id1 && db.length === 2 && db.find(r => r.id === id2).thamSo.ts.mai.dt === 8500 && db.find(r => r.id === id1).thamSo.ts.mai === undefined, "lưu thành bản mới: 2 bản ghi, bản cũ giữ tham số gốc");
  // 7. so sánh, CSV, GeoJSON gộp, GeoJSON một kết quả
  E(`$("a2bkTatCa").checked = true; $("a2bkTatCa").dispatchEvent(new Event("change")); 0`);
  ok(!$("a2bkSSB").disabled && !$("a2bkGopB").disabled && !$("a2bkCsvB").disabled, "chọn tất cả: mở khoá so sánh và xuất gộp");
  $("a2bkSSB").click(); await sleep(10);
  const D = $("a2bkDlg"), th = [...D.querySelectorAll("tr:first-child th")].map(e => e.textContent), rows = [...D.querySelectorAll("tr")].slice(1);
  const hangCay = rows.find(r => /^mái đỏ \(%\)/.test(r.cells[0].textContent));
  ok(D.open && th.length === 4 && /chênh lệch/.test(th[3]) && rows.length >= 25 && hangCay && +hangCay.cells[3].textContent < 0 && rows.some(r => /tham số khác mặc định/.test(r.cells[0].textContent) && /mai\.dt = 8500/.test(r.cells[2].textContent)),
     `bảng so sánh: ${rows.length} chỉ tiêu × 2 kết quả + cột chênh lệch (mái đỏ: ${hangCay && hangCay.cells[3].textContent} điểm %), có tham số khác mặc định`);
  D.querySelector("#a2bkDlgCsv").click(); await sleep(10);
  const csv = await docBlob(blobs[blobs.length - 1]), hc = csv.replace(/^﻿/, "").split(/\r?\n/);
  ok(/so_sanh_2_ket_qua.*\.csv$/.test(E("__dl[__dl.length - 1]")) && /^chỉ tiêu,/.test(hc[0]) && hc[0].split(",").length === 4 && hc.length === rows.length + 1, "xuất CSV bảng so sánh");
  D.querySelector("#a2bkDlgDong").click();
  $("a2bkGopB").click(); await sleep(10);
  gj = JSON.parse(await docBlob(blobs[blobs.length - 1]));
  ok(new Set(gj.features.map(f => f.properties.ket_qua_id)).size === 2 && gj.metadata.ket_qua.length === 2 && gj.metadata.ket_qua.every(m => m.phuong_phap && m.anh && m.anh.k), "GeoJSON gộp: đối tượng ghi kết quả gốc, siêu dữ liệu từng kết quả");
  bam(id1, "xuat"); await sleep(10); gj = JSON.parse(await docBlob(blobs[blobs.length - 1]));
  ok(gj.metadata.ket_qua.id === id1 && gj.metadata.ket_qua.ten === "Phường thử · tham số gốc" && gj.features.length === r1.fc.features.length && gj.metadata.thong_ke.so_diem_anh.length === 5, "⬇ một kết quả: GeoJSON có siêu dữ liệu (tên, thống kê)");
  // 8. kết quả mới, rồi lấy ảnh khung khác: tự lưu, nhà ngoài khung mới bị bỏ khỏi phiên mới
  $("a2bkLamMoiB").click(); await until(() => !E("A2BK.dang") && E("MHU.ds.length") === 0 && !E("A2BU.S"), 5000, "kết quả mới");
  ok(E("A2BK.ds.length") === 2 && !!E("A2BU.anh"), "＋ kết quả mới trên cùng ảnh (kết quả đang mở không có thay đổi nên không tự lưu)");
  await E(`mhNhaTu({hop: [200, 50, 301, 131]})`); await sleep(20); ok(E("MHU.ds.length") === 1 && E("A2BK.ban"), "thêm 1 nhà vào kết quả mới (chưa lưu)");
  E(`map.panBy([4000, 0], {animate: false}); 0`); await sleep(20);
  ok(/lựa chọn hiện tại khác ảnh này/.test($("a2bAnhTT").textContent), "dời bản đồ: dòng ảnh báo lựa chọn đã khác ảnh đang có");
  const xb0 = E("__xbO"); $("a2bLayB").click(); await sleep(20); await until(() => !E("A2BU.chay") && E("A2BK.ds.length") === 3, 20000, "tự lưu khi lấy ảnh khác");
  const tu = E("A2BK.ds").find(r => /tự lưu/.test(r.ten));
  ok(tu && tu.dem.nhaMH === 1 && !E("A2BK.dang") && E("MHU.ds.length") === 0 && E("__xbO") > xb0 && !E("A2BU.S"), `lấy ảnh khung khác: tự lưu «${tu && tu.ten}», phiên mới không mang nhà ngoài khung`);
  // 9. mở lại kết quả 1: tái lập
  const xb = E("__xbO"); bam(id1, "mo"); await until(() => E("A2BK.dang") === id1 && !E("A2BU.chay") && E("A2BU.S") && !E("A2BK.ban"), 60000, "mở lại");
  const tk = E("Array.from(A2BU.S.tk.n)");
  ok(E("__xbO") === xb + nO && JSON.stringify(E("A2BU.ts")) === JSON.stringify({slic: {k: 900}}) && E("MHU.ds.length") === 5 && E("A2BU.nha.length") === 1 && JSON.stringify(tk) === JSON.stringify(r1.tk.n) && E("A2BU.S.dg.khoi.length") === r1.dem.khoi,
     `✎ mở lại: lấy lại đúng khung ảnh, tham số gốc, 5 nhà mô hình + 1 nhà tay; luật màu chạy lại cho đúng thống kê đã lưu (${tk.join(", ")})`);
  $("mhBoB").click(); await sleep(10); await until(() => !E("A2BU.chay") && E("A2BK.ban"), 30000, "sửa");
  $("a2bkLuuB").click(); await until(() => !E("A2BK.ban"), 5000, "lưu thay đổi"); db = await dbDoc();
  ok(db.length === 3 && db.find(r => r.id === id1).dem.nhaMH === 4 && db.find(r => r.id === id1).ten === "Phường thử · tham số gốc", "sửa (bỏ 1 nhà) rồi «Lưu thay đổi»: cập nhật đúng bản ghi, giữ tên");
  // 10. xoá
  bam(id2, "xoa"); await until(() => E("A2BK.ds.length") === 2, 5000, "xoá"); db = await dbDoc();
  ok(db.length === 2 && !db.some(r => r.id === id2) && !hang(id2) && !E(`A2BK.lop["${id2}"]`), "🗑 xoá kết quả khỏi danh sách, IndexedDB, bản đồ");
  ok(errs.length === 0, loiJS(errs));
  // 11. mở trang lần hai: nạp lại kết quả và lớp đã bật
  const B = moTrang({geoman: true, truoc: w2 => { caiIDB(w2); w2.localStorage.setItem("laymau_hp_a2bk_hien", JSON.stringify({[id1]: 1})); }});
  await until(() => B.E("MAN") && B.E("A2BK.san") && B.E("A2BK.ds.length") === 2, 10000, "trang lần hai");
  ok(!!B.E(`A2BK.lop["${id1}"]`) && B.E("A2BK.ds").some(r => r.id === id1 && r.dem.nhaMH === 4), "mở lại trang: 2 kết quả nạp từ IndexedDB, kết quả đã bật hiện lại trên bản đồ");
  B.E(`setLang("ru")`); await B.sleep(20); B.$("bA2B").click(); await B.sleep(30);
  ok(/Получить снимок/.test(B.$("a2bLayB").textContent) && /Цветовые правила/.test(B.$("a2bChayB").textContent) && /Слои и результаты/.test(B.$("a2bLopW").querySelector("summary").textContent)
     && /Сравнить/.test(B.$("a2bkSSB").textContent) && /кварталов застройки/.test(B.$("a2bkDS").textContent) && /(3\.29)/.test(B.E("I18N.ru.__html.helpBody")), "tiếng Nga: nút, khối lớp và kết quả, danh sách, trợ giúp");
  ok(B.errs.length === 0, loiJS(B.errs));
  xong();
})().catch(e => { console.error(e); process.exit(1); });
