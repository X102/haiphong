// Bản 3.35: chọn và xoá vùng biến động trong kết quả Hồi quy chỉ số. Cảnh giả lập (12 ngày chụp mỗi năm 2019-2021): bốn khối có NDVI đổi
// bậc giữa 15/05 và 15/06/2020 — A giảm (lớn), B giảm (nhỏ), C tăng (lớn), D giảm (rất nhỏ); phần còn lại là thực vật ổn định.
// Kiểm: tích theo điều kiện (diện tích, khung nhìn), Ctrl + nhấp viền, xoá vùng đã tích, xoá vùng này; số thứ tự giữ nguyên, diện tích cấp
// giảm/tăng tính lại, chỗ xoá tô xám và có trong chú giải, giá trị tại điểm, nhận định, CSV; vẫn loại khi phân cấp lại; khôi phục; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
(async () => {
  const {w, $, E, sleep, key, until, errs} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.35", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  E(`window.GEN = {
    ngay: {}, x0: null, x1: null, y0: null, y1: null, canh: {},
    khoi: [["A", 0.05, 0.25, 0.10, 0.40, -1], ["B", 0.40, 0.50, 0.10, 0.20, -1], ["C", 0.60, 0.90, 0.50, 0.90, 1], ["D", 0.10, 0.16, 0.70, 0.76, -1]],
    vung(X, Y) { const fx = (X - GEN.x0) / (GEN.x1 - GEN.x0), fy = (Y - GEN.y0) / (GEN.y1 - GEN.y0); for (const k of GEN.khoi) if (fx >= k[1] && fx < k[2] && fy >= k[3] && fy < k[4]) return k; return null; },
    ndvi(X, Y, t) { const k = GEN.vung(X, Y), n = 0.01 * (((Math.floor(X / 10) * 31 + Math.floor(Y / 10) * 17) % 13) / 13), s = 0.04 * Math.sin(2 * Math.PI * t);
      if (!k) return 0.6 + s + n; const sau = t >= 2020 + 151 / 366; return (k[5] < 0 ? (sau ? 0.25 : 0.8) : (sau ? 0.85 : 0.3)) + s + n; },
    may(X, Y, di) { return (Math.floor(X / 10) + Math.floor(Y / 10) + di) % 11 === 0; }
  };
  [2019, 2020, 2021].forEach(y => { GEN.ngay[y] = Array.from({length: 12}, (_, m) => y + "-" + String(m + 1).padStart(2, "0") + "-15"); });
  S2OC.tim = async o => { const y = +o.datetime.split("/")[1].slice(0, 4); return (GEN.ngay[y] || []).map((d, di) => { const sc = {id: y + "_" + di, ngay: d, di, epsg: 32648, s: 1e-4, o: 0, ng: "s2", may: 10, f: {}}; GEN.canh[sc.id] = sc; return sc; }); };
  S2OC.url = (sc, b) => "fake://" + sc.id + "/" + b; S2OC.chuanBi = async () => {};
  S2OC.layMau = async (u, G) => { const m = /^fake:\\/\\/([^/]+)\\/(\\w+)$/.exec(u), sc = GEN.canh[m[1]], b = m[2], n = G.X.length, o = new Float32Array(n);
    if (GEN.x0 == null) { let a = Infinity, z = -Infinity, c = Infinity, e = -Infinity; for (let k = 0; k < n; k++) { a = Math.min(a, G.X[k]); z = Math.max(z, G.X[k]); c = Math.min(c, G.Y[k]); e = Math.max(e, G.Y[k]); } GEN.x0 = a; GEN.x1 = z; GEN.y0 = c; GEN.y1 = e;
      GEN.vi = Array.from(G.X, (X, k) => { const q = GEN.vung(X, G.Y[k]); return q ? q[0] : ""; }); }
    const t = HQC.namTP(sc.ngay);
    for (let k = 0; k < n; k++) { const X = G.X[k], Y = G.Y[k];
      if (b === "SCL") o[k] = GEN.may(X, Y, sc.di) ? 9 : 4;
      else { const v = GEN.ndvi(X, Y, t), b8 = 3000; o[k] = b === "B8" ? b8 : b === "B4" ? b8 * (1 - v) / (1 + v) : 1000; } }
    return o; };
  0`);
  $("bHQ").click(); await until(() => !$("hqP").hidden && $("hqVung").options.length > 2, 4000, "mở bảng hồi quy");
  const dat = (id, v) => { $(id).value = String(v); $(id).dispatchEvent(new w.Event("change")); };
  dat("hqVung", "tinh"); dat("hqLuoi", "300"); dat("hqA", 2019); dat("hqB", 2021);
  $("hqChay").click(); await until(() => /xong/.test($("hqTT").textContent) || /lỗi/.test($("hqTT").textContent), 60000, "tính hồi quy");
  ok(/xong: 3 năm, 3 kỳ/.test($("hqTT").textContent), "trạng thái: " + $("hqTT").textContent);
  E(`HQ.ky = HQ.kq.ky.find(k => k.k === "2019-2021") ? "2019-2021" : HQ.kq.ky[HQ.kq.ky.length - 1].k; hqVeHet(); hqTab("vbd")`); await sleep(80);

  // ---------- 1. các vùng và ô mới
  const V0 = E(`(() => { const K = HQ.kq, ky = hqKyDang(), V = hqVbdDS(K, ky), khoi = d => { const c = {}; d.px.forEach(i => { const k = GEN.vi[i] || "-"; c[k] = (c[k] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; };
    return {ky: ky.k, ds: V.ds.map(d => ({id: d.id, loai: d.loai, ha: d.ha, khoi: khoi(d)})), dt1: ky.dt[1] + ky.dt[2], dt5: ky.dt[4] + ky.dt[5]}; })()`);
  const id = k => (V0.ds.find(d => d.khoi === k) || {}).id, ha = k => (V0.ds.find(d => d.khoi === k) || {}).ha;
  ok(id("A") && id("B") && id("C") && id("D") && V0.ds.find(d => d.khoi === "C").loai === "tang", `kỳ ${V0.ky}: ${V0.ds.length} vùng — A #${id("A")} ${ha("A").toFixed(2)} ha, B #${id("B")} ${ha("B").toFixed(2)}, C #${id("C")} (tăng) ${ha("C").toFixed(2)}, D #${id("D")} ${ha("D").toFixed(2)}`);
  ok(!!$("hqXDk") && $("hqXDk").options.length === 9 && w.document.querySelector('#hqVbd [data-hx="xoa"]').disabled && w.document.querySelectorAll("#hqVbd [data-bc]").length === V0.ds.length, "ô tích theo điều kiện (9 điều kiện), nút xoá (chưa có vùng tích)");

  // ---------- 2. tích theo diện tích rồi xoá
  dat("hqXDk", "nho"); $("hqXGt").value = String(((ha("D") + ha("B")) / 2).toFixed(3)); $("hqXGt").dispatchEvent(new w.Event("change"));
  E(`document.querySelector('#hqVbd [data-hx="tich"]').click()`); await sleep(40);
  ok(E("[...BCA.chon].join()") === String(id("D")) && /Xoá vùng đã tích \(1\)/.test(w.document.querySelector('#hqVbd [data-hx="xoa"]').textContent), "tích theo «diện tích nhỏ hơn»: chỉ D");
  E(`document.querySelector('#hqVbd [data-hx="xoa"]').click()`); await sleep(80);
  const X1 = E(`(() => { const K = HQ.kq, ky = hqKyDang(), V = hqVbdDS(K, ky); let xam = 0, nD = 0, conA = 0, nA = 0;
    // canvas giả của trang thử không giữ điểm ảnh; tạm thay bằng ngữ cảnh có bộ đệm để đọc lại ảnh đã vẽ
    const g0 = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function () { const cv = this; if (!cv._ctx) { let buf = null;
      cv._ctx = {canvas: cv, createImageData: (a, b) => ({width: a, height: b, data: new Uint8ClampedArray(a * b * 4)}), putImageData: img => { buf = new Uint8ClampedArray(img.data); },
        getImageData: (x, y, a, b) => ({width: a, height: b, data: buf ? new Uint8ClampedArray(buf) : new Uint8ClampedArray(a * b * 4)})}; } return cv._ctx; };
    let c; try { c = hqCanvas(K, ky, "lop"); } finally { HTMLCanvasElement.prototype.getContext = g0; }
    const d = c._ctx.getImageData(0, 0, c.width, c.height).data;
    for (let i = 0; i < K.N; i++) { if (GEN.vi[i] === "D" && ky.xoa && ky.xoa[i]) { nD++; if (d[i * 4] === 152 && d[i * 4 + 1] === 162 && d[i * 4 + 2] === 179 && d[i * 4 + 3] === 170) xam++; }
      if (GEN.vi[i] === "A" && ky.cls[i]) { nA++; if (d[i * 4 + 3] === 255) conA++; } }
    return {conA, nA, ids: V.ds.map(q => q.id).join(), nX: (ky.vbdXoa || []).length, dt1: ky.dt[1] + ky.dt[2], dtX: ky.dtXoa, nD, xam, cg: hqCGMuc(K, ky, "lop").map(q => q.ten).join("|"), chon: BCA.chon.size,
      tom: document.getElementById("hqTom").textContent, rac: (document.querySelector("#hqVbd .hq-x-rac") || {}).textContent || ""}; })()`);
  const conLai = V0.ds.filter(d => d.khoi !== "D").map(d => d.id).sort((a, b) => a - b).join();
  ok(X1.ids.split(",").map(Number).sort((a, b) => a - b).join() === conLai && X1.nX === 1 && X1.chon === 0, `xoá D: còn các vùng ${X1.ids} (số thứ tự giữ nguyên)`);
  ok(Math.abs((V0.dt1 - X1.dt1) - X1.dtX) < 0.02 && X1.dtX > 0 && X1.nD > 0 && X1.xam === X1.nD && X1.nA > 0 && X1.conA === X1.nA, `diện tích cấp giảm bớt ${(V0.dt1 - X1.dt1).toFixed(3)} ha = diện tích đã xoá ${X1.dtX.toFixed(3)} ha; ${X1.xam}/${X1.nD} điểm ảnh D tô xám, A giữ màu ${X1.conA}/${X1.nA}`);
  ok(/vùng đã xoá \(không tính\)/.test(X1.cg) && /Đã xoá thủ công 1 vùng/.test(X1.tom) && /Đã xoá 1 vùng/.test(X1.rac), "chú giải, nhận định, danh sách vùng đã xoá");
  const tai = E(`(() => { const K = HQ.kq, ky = hqKyDang(), i = ky.xoa.findIndex(x => x), ll = CORE.pixToLL(K.g, (i % K.g.w) + 0.5, Math.floor(i / K.g.w) + 0.5); const r = hqTaiDiem(L.latLng(ll[1], ll[0])); return r ? r[1] : ""; })()`);
  ok(/vùng đã xoá khỏi kết quả/.test(tai), "giá trị tại điểm: «vùng đã xoá khỏi kết quả»");
  E(`window.TAI = []; { const d0 = download; download = function (ten, du, kieu) { TAI.push({ten, du}); return d0.apply(this, arguments); }; }`);
  await E("hqVbdCSV()"); await sleep(30);
  const csv = E("String(TAI[TAI.length - 1].du)").replace(/^﻿/, "").split(/\r?\n/).slice(1).map(l => +l.split(",")[4]).filter(x => x);
  ok(csv.length === V0.ds.length - 1 && !csv.includes(id("D")), `CSV vùng biến động không còn vùng #${id("D")} (${csv.length} vùng)`);

  // ---------- 3. Ctrl + nhấp viền trên bản đồ, xoá vùng này
  E(`(() => { const ly = HQV.poly[${id("B")}]; ly.fire("click", {originalEvent: new MouseEvent("click", {ctrlKey: true, bubbles: true})}); })()`); await sleep(20);
  const cB = E(`[BCA.chon.has(${id("B")}), !!(document.querySelector('#hqVbd [data-bc="${id("B")}"]') || {}).checked, HQV.poly[${id("B")}].getLayers()[0].options.dashArray, !!document.querySelector('#hqVbd [data-bc="${id("B")}"]')].join("|")`);
  ok(cB === "true|true|6 4|true", "Ctrl + nhấp viền B: tích B, ô tích bật, viền nét đứt (" + cB + ")");
  E(`(() => { const ly = HQV.poly[${id("B")}]; ly.fire("click", {originalEvent: new MouseEvent("click", {shiftKey: true, bubbles: true})}); })()`); await sleep(20);
  ok(E(`!BCA.chon.has(${id("B")})`), "Shift + nhấp lần nữa: bỏ tích");
  E(`hqVbdChon(${id("C")}, false)`); await sleep(30);
  E(`document.querySelector("#hqVbdCT [data-vctxoa]").click()`); await sleep(80);
  const X2 = E(`(() => { const ky = hqKyDang(); return {ids: hqVbdDS(HQ.kq, ky).ds.map(q => q.id), nX: ky.vbdXoa.length, dt5: ky.dt[4] + ky.dt[5]}; })()`);
  ok(!X2.ids.includes(id("C")) && X2.nX === 2 && X2.dt5 < V0.dt5 * 0.2, `«Xoá vùng này» với C (tăng): diện tích cấp tăng còn ${X2.dt5.toFixed(2)} ha (trước ${V0.dt5.toFixed(2)})`);

  // ---------- 4. phân cấp lại: vùng đã xoá vẫn bị loại
  E("window.NG0 = [HQ.o.c1, HQ.o.c2, HQ.o.d1, HQ.o.d2]; HQ.o.c1 *= 0.8; HQ.o.c2 *= 0.8; if (HQ.o.d1) { HQ.o.d1 *= 0.8; HQ.o.d2 *= 0.8; } window.T0 = hqKyDang().t2; hqPhanCap(HQ.kq); hqVeHet()"); await sleep(80);
  const X3 = E(`(() => { const K = HQ.kq, ky = hqKyDang(), V = hqVbdDS(K, ky); let lap = 0; V.ds.forEach(d => d.px.forEach(i => { if (GEN.vi[i] === "C" || GEN.vi[i] === "D") lap++; }));
    return {n: V.ds.length, lap, nX: ky.vbdXoa.length, dtX: ky.dtXoa, doi: ky.t2 < T0}; })()`);
  ok(X3.doi && X3.lap === 0 && X3.n === V0.ds.length - 2 && X3.nX === 2, `phân cấp lại (đổi ngưỡng): ${X3.n} vùng, không vùng nào chứa điểm ảnh của C, D đã xoá`);

  // ---------- 5. khôi phục
  E(`document.querySelector('#hqVbd [data-hxk="0"]').click()`); await sleep(80);
  const X4 = E(`(() => { const K = HQ.kq, ky = hqKyDang(), V = hqVbdDS(K, ky); return {n: V.ds.length, d: V.ds.some(d => d.px.some(i => GEN.vi[i] === "D")), nX: ky.vbdXoa.length}; })()`);
  ok(X4.d && X4.nX === 1 && X4.n === V0.ds.length - 1, "khôi phục D (sau khi đã phân cấp lại thì tính lại toàn bộ)");
  E(`document.querySelector('#hqVbd [data-hx="khoiphuc"]').click()`); await sleep(80);
  const X5 = E(`(() => { const K = HQ.kq, ky = hqKyDang(), V = hqVbdDS(K, ky); return {n: V.ds.length, xoa: !!ky.xoa, dt1: ky.dt[1] + ky.dt[2], dt5: ky.dt[4] + ky.dt[5], rac: !!document.querySelector("#hqVbd .hq-x-rac")}; })()`);
  ok(X5.n === V0.ds.length && !X5.xoa && Math.abs(X5.dt1 - V0.dt1) < 1e-6 && Math.abs(X5.dt5 - V0.dt5) < 1e-6 && !X5.rac, "khôi phục tất cả: đủ vùng, diện tích như ban đầu");

  // ---------- 6. tích trong khung nhìn; khôi phục nhanh không đánh số lại
  E(`(() => { const d = hqVbdDS(HQ.kq, hqKyDang()).ds.find(q => q.px.some(i => GEN.vi[i] === "A")); map.fitBounds([[d.bbLL[1], d.bbLL[0]], [d.bbLL[3], d.bbLL[2]]], {animate: false}); window.IDA = d.id; })()`);
  dat("hqXDk", "khung"); E(`document.querySelector('#hqVbd [data-hx="tich"]').click()`); await sleep(30);
  ok(E("BCA.chon.has(IDA)"), "tích «trong khung nhìn bản đồ»: có vùng A đang xem");
  E(`BCA.chon.clear(); BCA.chon.add(IDA); document.querySelector('#hqVbd [data-hx="xoa"]').click()`); await sleep(50);
  E(`document.querySelector('#hqVbd [data-hx="khoiphuc"]').click()`); await sleep(50);
  ok(E("hqVbdDS(HQ.kq, hqKyDang()).ds.some(d => d.id === IDA) && hqVbdDS(HQ.kq, hqKyDang()).ds.map(d => d.id).join() === [...hqVbdDS(HQ.kq, hqKyDang()).ds].sort((a, b) => a.id - b.id).map(d => d.id).join()"), "xoá rồi khôi phục ngay: vùng trở lại với số thứ tự cũ");

  // ---------- 7. tiếng Nga
  E(`setLang("ru")`); await sleep(150);
  ok(/Удалить отмеченные участки/.test($("hqVbd").textContent) && /площадь меньше/.test($("hqXDk").textContent), "tiếng Nga");
  E(`setLang("vi")`); await sleep(50);
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
