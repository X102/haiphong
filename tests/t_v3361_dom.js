// Bản 3.36.1: bấm chọn vùng biến động ở mọi chỗ; bằng chứng ảnh tại điểm. Cảnh giả lập như t_v335_dom.js (bốn khối A, B giảm, C tăng,
// D giảm rất nhỏ; NDVI đổi bậc giữa 15/05 và 15/06/2020), tìm cảnh lọc đúng khoảng ngày như t_v326_dom.js để đọc được ảnh bằng chứng.
// Kiểm: viền vẽ theo khung nhìn, không phụ thuộc thứ tự xếp bảng (trước đây chỉ 200 vùng đầu bảng); kéo bản đồ thì vẽ lại; bấm vào
// điểm ảnh giữa vùng (không trúng viền, kể cả vùng chưa có viền) chọn đúng vùng; Ctrl + bấm tích; bấm chỗ không đổi không làm gì;
// thẻ «Tại điểm»: bấm bản đồ là đọc chuỗi, có nút vùng chứa điểm, bằng chứng ảnh tại điểm (hộp thoại, mặt nạ một ô, mốc 15/05 –
// 15/06/2020, xuất PNG tên diem_…); bằng chứng ảnh của vùng; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
(async () => {
  const {w, $, E, sleep, key, until, errs, blobs} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.36.1", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  E(`window.GEN = {
    ngay: {}, x0: null, x1: null, y0: null, y1: null, canh: {},
    khoi: [["A", 0.05, 0.25, 0.10, 0.40, -1], ["B", 0.40, 0.50, 0.10, 0.20, -1], ["C", 0.60, 0.90, 0.50, 0.90, 1], ["D", 0.10, 0.16, 0.70, 0.76, -1]],
    vung(X, Y) { const fx = (X - GEN.x0) / (GEN.x1 - GEN.x0), fy = (Y - GEN.y0) / (GEN.y1 - GEN.y0); for (const k of GEN.khoi) if (fx >= k[1] && fx < k[2] && fy >= k[3] && fy < k[4]) return k; return null; },
    ndvi(X, Y, t) { const k = GEN.vung(X, Y), n = 0.01 * (((Math.floor(X / 10) * 31 + Math.floor(Y / 10) * 17) % 13) / 13), s = 0.04 * Math.sin(2 * Math.PI * t);
      if (!k) return 0.6 + s + n; const sau = t >= 2020 + 151 / 366; return (k[5] < 0 ? (sau ? 0.25 : 0.8) : (sau ? 0.85 : 0.3)) + s + n; },
    may(X, Y, di) { return (Math.floor(X / 10) + Math.floor(Y / 10) + di) % 11 === 0; }
  };
  [2019, 2020, 2021].forEach(y => { GEN.ngay[y] = Array.from({length: 12}, (_, m) => y + "-" + String(m + 1).padStart(2, "0") + "-15"); });
  S2OC.tim = async o => { const [a, b] = o.datetime.split("/").map(s => s.slice(0, 10)), out = [];
    Object.keys(GEN.ngay).forEach(y => GEN.ngay[y].forEach((d, di) => { if (d >= a && d <= b) { const sc = {id: y + "_" + di, ngay: d, di, epsg: 32648, s: 1e-4, o: 0, ng: "s2", may: 10, f: {}}; GEN.canh[sc.id] = sc; out.push(sc); } }));
    return out; };
  S2OC.url = (sc, b) => "fake://" + sc.id + "/" + b; S2OC.chuanBi = async () => {};
  S2OC.layMau = async (u, G) => { const m = /^fake:\\/\\/([^/]+)\\/(\\w+)$/.exec(u), sc = GEN.canh[m[1]], b = m[2], n = G.X.length, o = new Float32Array(n);
    if (GEN.x0 == null) { let a = Infinity, z = -Infinity, c = Infinity, e = -Infinity; for (let k = 0; k < n; k++) { a = Math.min(a, G.X[k]); z = Math.max(z, G.X[k]); c = Math.min(c, G.Y[k]); e = Math.max(e, G.Y[k]); } GEN.x0 = a; GEN.x1 = z; GEN.y0 = c; GEN.y1 = e;
      GEN.vi = Array.from(G.X, (X, k) => { const q = GEN.vung(X, G.Y[k]); return q ? q[0] : ""; }); }
    const t = HQC.namTP(sc.ngay);
    for (let k = 0; k < n; k++) { const X = G.X[k], Y = G.Y[k];
      if (b === "SCL") o[k] = GEN.may(X, Y, sc.di) ? 9 : 4;
      else { const v = GEN.ndvi(X, Y, t), b8 = 3000; o[k] = b === "B8" ? b8 : b === "B4" ? b8 * (1 - v) / (1 + v) : 1000; } }
    return o; };
  window.TAI = []; { const d0 = download; download = function (ten, du, kieu) { TAI.push(ten); return d0.apply(this, arguments); }; }
  0`);
  $("bHQ").click(); await until(() => !$("hqP").hidden && $("hqVung").options.length > 2, 4000, "mở bảng hồi quy");
  const dat = (id, v) => { $(id).value = String(v); $(id).dispatchEvent(new w.Event("change")); };
  dat("hqVung", "tinh"); dat("hqLuoi", "300"); dat("hqA", 2019); dat("hqB", 2021);
  $("hqChay").click(); await until(() => /xong/.test($("hqTT").textContent) || /lỗi/.test($("hqTT").textContent), 60000, "tính hồi quy");
  ok(/xong: 3 năm, 3 kỳ/.test($("hqTT").textContent), "trạng thái: " + $("hqTT").textContent);
  E(`HQ.ky = HQ.kq.ky[HQ.kq.ky.length - 1].k; hqVeHet(); hqTab("vbd"); BCA.o.wb = false`); await sleep(80);
  // tâm (lat, lon) của một điểm ảnh giữa khối và số vùng của khối
  E(`window.GIUA = k => { const K = HQ.kq, g = K.g; let sx = 0, sy = 0, n = 0; for (let i = 0; i < K.N; i++) if (GEN.vi[i] === k) { sx += i % g.w; sy += Math.floor(i / g.w); n++; }
      const x = Math.round(sx / n), y = Math.round(sy / n), ll = CORE.pixToLL(g, x + 0.5, y + 0.5); return {i: y * g.w + x, lat: ll[1], lon: ll[0]}; };
     window.IDK = k => hqVbdIdx(HQ.kq, hqKyDang())[GIUA(k).i];
     window.BAM = (k, mod) => hqBanDoBam({latlng: L.latLng(GIUA(k).lat, GIUA(k).lon), originalEvent: new MouseEvent("click", mod || {})}); 0`);
  const id = E(`({A: IDK("A"), B: IDK("B"), C: IDK("C"), D: IDK("D"), n: hqVbdDS(HQ.kq, hqKyDang()).ds.length})`);
  ok(id.A && id.B && id.C && id.D && new Set([id.A, id.B, id.C, id.D]).size === 4, `bảng điểm ảnh → vùng: A #${id.A}, B #${id.B}, C #${id.C}, D #${id.D} (${id.n} vùng)`);

  // ---------- 1. viền theo khung nhìn, không theo thứ tự xếp bảng
  E(`HQV.xep = {k: "ha", d: "tang"}; hqVbdVe(); (() => { const d = hqVbdTim(IDK("C")); map.fitBounds([[d.bbLL[1], d.bbLL[0]], [d.bbLL[3], d.bbLL[2]]], {animate: false}); })()`); await sleep(350);
  let co = E(`Object.keys(HQV.poly).map(Number)`);
  ok(co.includes(id.C) && !co.includes(id.D) && E("HQV.daVe") === co.length, `khung nhìn quanh C, bảng xếp diện tích tăng dần: viền có C (vùng lớn nhất), không có D ở xa (${co.join(", ")})`);
  E(`(() => { const d = hqVbdTim(IDK("D")); map.fitBounds([[d.bbLL[1], d.bbLL[0]], [d.bbLL[3], d.bbLL[2]]], {animate: false}); })()`); await sleep(350);
  co = E(`Object.keys(HQV.poly).map(Number)`);
  ok(co.includes(id.D), "kéo bản đồ sang D: vẽ lại, có viền D");
  E(`(() => { const b = HQ.kq.g.bb, a = CORE.m2ll(b[0], b[1]), z = CORE.m2ll(b[2], b[3]); map.fitBounds([[a[1], a[0]], [z[1], z[0]]], {animate: false}); })()`); await sleep(350);
  ok(E(`Object.keys(HQV.poly).length`) === id.n && !/đang vẽ viền/.test(E(`(document.getElementById("hqVbdVienTT") || {}).textContent || ""`)), "cả phạm vi trong khung nhìn: viền mọi vùng, không có dòng báo thiếu viền");

  // ---------- 2. bấm vào giữa vùng (không trúng viền)
  E(`(() => { const d = hqVbdTim(IDK("D")); map.fitBounds([[d.bbLL[1], d.bbLL[0]], [d.bbLL[3], d.bbLL[2]]], {animate: false}); })()`); await sleep(350);
  E(`HQV.chon = null; BAM("A")`); await sleep(60);
  ok(E("HQV.chon") === id.A && !!E(`HQV.poly[${id.A}]`) && new RegExp("#" + id.A).test($("hqVbdCT").textContent), `bấm giữa A (A chưa có viền vì ngoài khung nhìn): chọn A, thêm viền, hiện chi tiết vùng #${id.A}`);
  E(`BAM("B", {ctrlKey: true})`); await sleep(30);
  ok(E(`BCA.chon.has(${id.B})`) && E("HQV.chon") === id.A, "Ctrl + bấm giữa B: tích B, vùng đang chọn vẫn là A");
  E(`BAM("B", {shiftKey: true})`); await sleep(30);
  ok(!E(`BCA.chon.has(${id.B})`), "Shift + bấm lần nữa: bỏ tích B");
  E(`(() => { const K = HQ.kq, g = K.g, I = hqVbdIdx(K, hqKyDang()); let i = 0; while (I[i] || GEN.vi[i]) i++; const ll = CORE.pixToLL(g, i % g.w + 0.5, Math.floor(i / g.w) + 0.5);
     hqBanDoBam({latlng: L.latLng(ll[1], ll[0]), originalEvent: new MouseEvent("click")}); })()`); await sleep(30);
  ok(E("HQV.chon") === id.A, "bấm chỗ không biến động: không đổi vùng đang chọn");

  // ---------- 3. thẻ «Tại điểm»: bấm bản đồ là đọc chuỗi
  E(`hqTab("diem"); BAM("A")`);
  await until(() => !!$("hqDiem").querySelector("[data-dbc]"), 20000, "chuỗi tại điểm");
  const D = E(`({n: HQ.diem.obs.length, tt: document.getElementById("hqDiemTT").textContent, vung: (document.querySelector("#hqDiem .hq-dbc") || {}).textContent || ""})`);
  ok(D.n >= 20 && new RegExp("#" + id.A).test(D.vung) && !!$("hqDiem").querySelector("[data-dvung]") && !!$("hqDiem").querySelector("[data-dbcv]"), `bấm bản đồ ở thẻ «Tại điểm»: ${D.n} lần quan sát, ghi «điểm thuộc vùng #${id.A}», nút xem vùng, bằng chứng ảnh của vùng, tại điểm`);

  // ---------- 4. bằng chứng ảnh tại điểm
  $("hqDiem").querySelector("[data-dbc]").click();
  await until(() => E("!!BCA.S && !BCA.chay"), 30000, "xem trước bằng chứng tại điểm");
  const S = E(`(() => { const S = BCA.S, n = S.mat.reduce((a, v) => a + (v ? 1 : 0), 0); return {diem: !!S.d.diem, mat: n, ngay: S.Ms.map(M => M && M.ngay).join(), xem: (document.getElementById("bcaXem") || {}).textContent || "", ids: BCA.ids.join(), ds: bcaVungDS().length}; })()`);
  ok(S.diem && S.ds === 1 && S.mat > 0 && /điểm/.test(S.xem), `hộp thoại tại điểm: vùng giả một ô lưới (mặt nạ ${S.mat} điểm ảnh ảnh bằng chứng), ô xem trước ghi «${S.xem.trim()}»`);
  ok(S.ngay === "2020-05-15,2020-06-15", "mốc ảnh theo thời điểm thay đổi của ô: 15/05/2020 → 15/06/2020 (" + S.ngay + ")");
  const nb = blobs.length; $("bcaXuat").click(); await until(() => blobs.length > nb, 20000, "PNG tại điểm");
  ok(/_diem_\d+\.\d{5}_\d+\.\d{5}\.png$/.test(E("TAI[TAI.length - 1]")) && blobs[blobs.length - 1].type === "image/png", "xuất PNG: " + E("TAI[TAI.length - 1]"));
  E(`document.getElementById("dlgBCA").close()`);

  // ---------- 5. bằng chứng ảnh của vùng chứa điểm, nút xem vùng
  $("hqDiem").querySelector("[data-dbcv]").click(); await sleep(50);
  ok(E("BCA.diemD") === null && E("BCA.ids.join()") === String(id.A), `bằng chứng ảnh của vùng: hộp thoại cho vùng #${id.A} (không còn vùng giả)`);
  E(`BCA.tok++; BCA.chay = false; document.getElementById("dlgBCA").close()`);
  $("hqDiem").querySelector("[data-dvung]").click(); await sleep(80);
  ok(E("HQ.tab") === "vbd" && E("HQV.chon") === id.A, "nút «Xem vùng»: sang thẻ «Vùng biến động», chọn vùng chứa điểm");

  // ---------- 6. tiếng Nga
  E(`setLang("ru"); hqTab("diem"); hqVeDiem()`); await sleep(150);
  ok(/Снимки-доказательства в точке/.test($("hqDiem").textContent) && /Точка входит в участок изменений/.test($("hqDiem").textContent), "tiếng Nga");
  E(`setLang("vi")`); await sleep(50);
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
