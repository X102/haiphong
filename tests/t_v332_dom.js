// Bản 3.32, phần «Thay đổi cổ điển»: ngưỡng K–I theo ô và EM, lọc nhiễu hạt (ảnh radar giả), lệch đăng ký, từ – sang theo luật chỉ số,
// đánh giá độ chính xác Olofsson (tạo điểm phân tầng, giải đoán bằng nút và phím, kết quả, cảnh báo khi bản đồ đã đổi, xuất và nhập CSV).
// Cảnh giả lập của t_v326_dom.js: phần đất NDVI 0.8 -> 0.3 giữa 15/05 và 15/06/2020.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
(async () => {
  const {w, $, E, sleep, key, until, errs, blobs, docBlob} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.32", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  E("setYear(2025)"); key("o"); await sleep(50); await until(() => E("VG.xa && VG.xa.length") === 2, 5000, "ranh giới xã"); key("o"); await sleep(20);
  E(`window.GEN = {
    ngay: {}, x0: null, x1: null, canh: {},
    vung(X) { const a = GEN.x0 + (GEN.x1 - GEN.x0) / 3, b = GEN.x0 + 2 * (GEN.x1 - GEN.x0) / 3; return X < a ? "dat" : X < b ? "nuoc" : "xanh"; },
    ndvi(X, Y, t) { return GEN.ndviR(GEN.vung(X), t, 0.01 * (((Math.floor(X / 10) * 31 + Math.floor(Y / 10) * 17) % 13) / 13)); },
    ndviR(v, t, n) {
      if (v === "dat") return (t < 2020 + 151 / 366 ? 0.8 : 0.3) + 0.04 * Math.sin(2 * Math.PI * t) + n;          // tụt bậc giữa 15/05 và 15/06/2020 (31/05)
      if (v === "nuoc") return (t < 2020 ? -0.05 : -0.45) + n; return 0.6 + 0.05 * Math.sin(2 * Math.PI * t) + n; },
    may(X, Y, di) { return (Math.floor(X / 10) + Math.floor(Y / 10) + di) % 9 === 0; }
  };
  [2019, 2020, 2021].forEach(y => { GEN.ngay[y] = Array.from({length: 12}, (_, m) => y + "-" + String(m + 1).padStart(2, "0") + "-15"); });
  S2OC.tim = async o => { const [a, b] = o.datetime.split("/").map(s => s.slice(0, 10)), out = [];     // bản 3.26: lọc đúng khoảng ngày
    Object.keys(GEN.ngay).forEach(y => GEN.ngay[y].forEach((d, di) => { if (d >= a && d <= b) { const sc = {id: y + "_" + di, ngay: d, di, epsg: 32648, s: 1e-4, o: 0, ng: "s2", may: 10, f: {}}; GEN.canh[sc.id] = sc; out.push(sc); } }));
    return out; };

  S2OC.url = (sc, b) => "fake://" + sc.id + "/" + b; S2OC.chuanBi = async () => {};
  S2OC.layMau = async (u, G) => { const m = /^fake:\\/\\/([^/]+)\\/(\\w+)$/.exec(u), sc = GEN.canh[m[1]], b = m[2], n = G.X.length, o = new Float32Array(n);
    if (GEN.x0 == null) { let a = Infinity, z = -Infinity; for (let k = 0; k < n; k++) { a = Math.min(a, G.X[k]); z = Math.max(z, G.X[k]); } GEN.x0 = a; GEN.x1 = z; GEN.vi = Array.from(G.X, X => GEN.vung(X)); }
    const t = HQC.namTP(sc.ngay);
    for (let k = 0; k < n; k++) { const X = G.X[k], Y = G.Y[k];
      if (b === "SCL") o[k] = GEN.may(X, Y, sc.di) ? 9 : GEN.vung(X) === "nuoc" ? 6 : 4;
      else { const v = GEN.ndvi(X, Y, t), b8 = 3000; o[k] = b === "B8" ? b8 : b === "B4" ? b8 * (1 - v) / (1 + v) : 1000; } }
    return o; };
  GEN.doc = 0; { const _lm = S2OC.layMau; S2OC.layMau = async (u, G) => { GEN.doc++; return _lm(u, G); }; }
  0`);
  $("bHQ").click(); await until(() => !$("hqP").hidden && $("hqVung").options.length > 2, 4000, "mở bảng hồi quy");
  const dat = (id, v) => { $(id).value = String(v); $(id).dispatchEvent(new w.Event("change")); };
  dat("hqVung", "tinh"); dat("hqLuoi", "300"); dat("hqA", 2019); dat("hqB", 2021);
  $("hqChay").click(); await until(() => /xong/.test($("hqTT").textContent) || /lỗi/.test($("hqTT").textContent), 60000, "tính hồi quy");
  ok(/xong: 3 năm, 3 kỳ · 36 cảnh dùng được/.test($("hqTT").textContent), "trạng thái: " + $("hqTT").textContent);

  dat("hqKy", "2019-2020"); E(`hqTab("vbd")`); await sleep(400);
  await until(() => E(`!!hqVbdDS(HQ.kq, hqKyDang()).ds[0].tg`), 5000, "thời điểm vùng 1");
  const tin = () => [...$("msgs").children].map(d => d.textContent).slice(-1)[0] || "";
  E(`window.WBMOI = "2021-06-09"; timCha = async (rel, c) => { const q = REL.find(x => String(x[1]) === String(rel)); return {r: q && q[0] >= WBMOI ? 48376 : 5205, o: oCha(c, 0), k: 0}; };
     xbAnh = async () => { const c = document.createElement("canvas"); c.width = c.height = 256; return c; }; 0`);
  const chon = (id, v) => { $(id).value = v; $(id).dispatchEvent(new w.Event("change")); };
  E(`window.VUNG = () => { const D = CDU.du, a = cdcMang(D.M[0], D.ng, "NDVI"), b = cdcMang(D.M[1], D.ng, "NDVI"); return Array.from(a, (x, i) => (x !== x || b[i] !== b[i] ? -1 : x > 0.7 ? 0 : x < 0.2 ? 1 : 2)); }; 0`);
  $("bCDC").click(); await sleep(50);
  if ([...$("cdcVung").options].some(o => o.value === "tinh")) chon("cdcVung", "tinh");
  chon("cdcLuoiO", "300"); chon("cdcNg", "s2"); chon("cdcMoc", "ngay"); await sleep(30);
  $("cdcD1").value = "2020-05-15"; $("cdcD2").value = "2020-06-15"; $("cdcCua").value = "5"; $("cdcCua").dispatchEvent(new w.Event("change")); await sleep(20);
  chon("cdcPhep", "hieu"); chon("cdcBien", "NDVI"); chon("cdcCach", "ki"); await sleep(20);
  $("cdcLayB").click(); await until(() => E("!!CDU.kq && !CDU.chay") || /lỗi/.test($("cdcTT").textContent), 60000, "lấy ảnh");
  const tlDat = () => E(`(() => { const R = CDU.kq, V = VUNG(); let t = 0, n = 0, g = 0, m = 0; for (let q = 0; q < V.length; q++) { if (R.L[q] === 255 || V[q] < 0) continue; if (V[q] === 0) { n++; if (R.L[q] === 1) t++; } else { m++; if (R.L[q]) g++; } } return [t / n, g / m]; })()`);
  ok(!$("cdcLoc") && [...$("cdcCach").options].map(o => o.value).join() === "ki,kiO,otsu,em,ks,pv,tay", "nguồn Sentinel-2 không có ô lọc nhiễu hạt; danh sách ngưỡng có thêm K–I theo ô và EM");

  // ---------- 1. ngưỡng theo ô, EM
  chon("cdcCach", "kiO"); await sleep(60);
  let t = tlDat();
  ok(!$("cdcOCanh").parentElement.hidden && E("Array.isArray(CDU.kq.th.nO)") && /K–I theo ô 64 × 64/.test($("cdcKQ").textContent) && t[0] > 0.85 && t[1] < 0.05, `K–I theo ô: ${E("CDU.kq.th.nO.join('/')")} ô; phần đất giảm ${(100 * t[0]).toFixed(1)} %, phần khác ${(100 * t[1]).toFixed(1)} %`);
  chon("cdcOCanh", "32"); await sleep(60); ok(E("CDU.kq.th.o") === 32 && E("CDU.o.oCanh") === 32, "đổi cạnh ô 32: tính lại, nhớ lựa chọn");
  chon("cdcCach", "em"); await sleep(60); t = tlDat();
  ok(E("CDU.kq.th.cach") === "em" && t[0] > 0.85 && t[1] < 0.05, `EM hai Gauss: phần đất giảm ${(100 * t[0]).toFixed(1)} %, phần khác ${(100 * t[1]).toFixed(1)} %`);
  chon("cdcCach", "ki"); await sleep(60);

  // ---------- 2. lọc nhiễu hạt trên ảnh radar giả (băng VV, VH)
  const LS = E(`(() => { if (!GS_NG.s1) return null; const g = {w: 60, h: 50}, N = 3000, h = 7; let a = h; const r = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
    const B = GS_NG.s1.bang.map(() => Float32Array.from({length: N}, () => { let s = 0; for (let k = 0; k < 4; k++) s -= Math.log(r() || 1e-9); return 0.05 * s / 4; }));
    const D = {ng: "s1", g, M: [{B}, {B}]}, cv = x => { let s = 0, q = 0; x.forEach(v => { s += v; q += v * v; }); const m = s / x.length; return Math.sqrt(q / x.length - m * m) / m; };
    CDU.o.loc = "lee"; CDU.o.locR = 2; const M1 = cdcLocM(D, 0), M2 = cdcLocM(D, 0); CDU.o.loc = "frost"; const M3 = cdcLocM(D, 0); CDU.o.loc = "";
    return {bang: GS_NG.s1.bang.join(), cv0: cv(B[0]), cv1: cv(M1.B[0]), cv3: cv(M3.B[0]), nho: M1 === M2, khac: M3 !== M1, html: /cdcLoc/.test(cdcHTMLThem(CDU.o, "s1"))}; })()`);
  ok(LS && LS.cv1 < 0.5 * LS.cv0 && LS.cv3 < 0.6 * LS.cv0 && LS.nho && LS.khac && LS.html, `ảnh radar giả (${LS && LS.bang}): Lee hệ số biến thiên ${LS && LS.cv0.toFixed(2)} → ${LS && LS.cv1.toFixed(2)}, Frost → ${LS && LS.cv3.toFixed(2)}; nhớ ảnh đã lọc; nguồn radar có ô chọn bộ lọc`);

  // ---------- 3. lệch đăng ký
  $("lechB").click(); await sleep(50);
  ok(/Trong giới hạn nửa điểm ảnh/.test($("cdcLechK").textContent) && Math.abs(E("CDU.lech.r.dx")) < 0.5 && E("CDU.lech.b") === "B8", `lệch đăng ký (băng B8): ${E("CDU.lech.r.dx.toFixed(2)")}, ${E("CDU.lech.r.dy.toFixed(2)")} điểm ảnh`);

  // ---------- 4. từ – sang theo luật chỉ số
  ok(/luật chỉ số/.test($("tsNg").textContent), "nguồn lớp: luật chỉ số trên hai ảnh");
  $("tsB").click(); await until(() => E("!!CDU.ts"), 10000, "từ – sang");
  const TS = E(`(() => { const K = CDU.ts; let t = 0; for (let i = 1; i < 5; i++) for (let j = 1; j < 5; j++) t += K.trong[i][j]; return {d23: K.trong[2][3] / t, t, bang: !!document.querySelector("#cdcTsK table"), txt: document.getElementById("cdcTsK").textContent}; })()`);
  ok(TS.d23 > 0.8 && TS.bang && /Trong mặt nạ: .* ha đổi lớp/.test(TS.txt) && /Ngoài mặt nạ/.test(TS.txt), `trong mặt nạ: ${(100 * TS.d23).toFixed(1)} % là thực vật dày → thực vật thưa (NDVI 0.8 → 0.3)`);
  let nb = blobs.length; $("tsCSV").click(); await until(() => blobs.length > nb, 5000, "CSV từ – sang");
  ok(/^tu,sang,ha_trong_mat_na,ha_ngoai_mat_na/.test((await docBlob(blobs[blobs.length - 1])).replace(/^\ufeff/, "")), "CSV từ – sang");

  // ---------- 5. đánh giá độ chính xác (Olofsson)
  ok(/Gợi ý: .* cần khoảng \d+ điểm/.test($("cdcDgK").textContent), "gợi ý cỡ mẫu theo Olofsson");
  $("dgDoi").value = "20"; $("dgOn").value = "30"; $("dgKc").value = "1"; $("dgTaoB").click(); await sleep(80);
  const G0 = E(`(() => { const G = CDU.dg, d = [0, 0, 0]; G.mau.forEach(m => d[m.tang]++); return {n: G.mau.length, d, NI: G.NI, A: G.A, nhom: G.mau.slice(0, 10).map(m => m.tang).join("")}; })()`);
  ok(G0.d[1] === 20 && G0.d[0] === 30 && G0.n === G0.d[0] + G0.d[1] + G0.d[2] && G0.A > 0 && !/^(0{10}|1{10})$/.test(G0.nhom), `tạo ${G0.n} điểm kiểm tra (giảm ${G0.d[1]}, không đổi ${G0.d[0]}, tăng ${G0.d[2]}), thứ tự đã xáo trộn`);
  ok(!!$("dgCv0") && !!$("dgCv1") && !/lớp bản đồ:/.test($("cdcDgK").textContent) && E("!!CDU.dgLop"), "ô ảnh trước – sau, giải đoán mù (không hiện lớp bản đồ), điểm trên bản đồ");
  E(`window.TRUTH = (() => { const V = VUNG(); return CDU.dg.mau.map(m => (V[m.i] === 0 ? 1 : 0)); })(); 0`);
  const tc0 = E("TRUTH[0]"); $("cdcDgK").querySelector(`[data-dgtc="${tc0}"]`).click(); await sleep(30);
  ok(E("CDU.dg.mau[0].tc") === tc0 && E("CDU.dg.k") === 1, "bấm nút lớp: gán nhãn, sang điểm tiếp theo");
  const tc1 = E("TRUTH[1]"); $("dgCv0").closest("#cdcP").querySelector("[data-dgtc]").focus();
  $("cdcP").dispatchEvent(new w.KeyboardEvent("keydown", {key: String(tc1), bubbles: true})); await sleep(30);
  ok(E("CDU.dg.mau[1].tc") === tc1 && E("CDU.dg.k") === 2, "phím số: gán nhãn");
  $("cdcDgK").querySelector('[data-dgtc="-1"]').click(); await sleep(20); ok(E("CDU.dg.mau[2].tc") === -1, "không rõ: bỏ khỏi ước lượng");
  E(`CDU.dg.mau.forEach((m, t) => { if (t > 2) m.tc = TRUTH[t]; }); CDU.dg.mau[2].tc = TRUTH[2]; dgVe(); 0`); await sleep(30);
  const O = E(`(() => { const O = dgTinhKQ(CDU.dg); return {ua: O.ua[1], pa: O.pa[1], oa: O.oa, dt: O.dt[1], bd: O.dtBD[1], ci: O.dtCI[1], n: O.nMau}; })()`);
  ok(O.n === G0.n && O.ua > 0.95 && O.oa > 0.95 && Math.abs(O.dt - O.bd) / O.bd < 0.1, `kết quả: UA giảm ${(100 * O.ua).toFixed(1)} %, PA ${(100 * O.pa).toFixed(1)} %, OA ${(100 * O.oa).toFixed(1)} %; diện tích giảm ước lượng ${O.dt.toFixed(1)} ± ${O.ci.toFixed(1)} ha (bản đồ ${O.bd.toFixed(1)} ha)`);
  ok(/Độ chính xác toàn bộ/.test($("cdcDgK").textContent) && $("cdcDgK").querySelectorAll("table").length === 2, "bảng ma trận sai số và bảng ước lượng");
  nb = blobs.length; $("dgCSV").click(); await until(() => blobs.length > nb, 5000, "CSV điểm");
  const csvD = (await docBlob(blobs[blobs.length - 1])).replace(/^\ufeff/, "").split(/\r?\n/);
  ok(/^id,kinh_do,vi_do,tang_ban_do,ten_tang,tham_chieu,ten_tham_chieu/.test(csvD[0]) && csvD.length - 1 >= G0.n, "CSV điểm kiểm tra");
  nb = blobs.length; $("dgCSVKQ").click(); await until(() => blobs.length > nb, 5000, "CSV kết quả");
  ok(/^muc,lop,ha_ban_do,so_mau,ha_uoc_luong/.test((await docBlob(blobs[blobs.length - 1])).replace(/^\ufeff/, "")), "CSV kết quả Olofsson");
  // nhập CSV: đổi nhãn 3 điểm
  const doi = csvD.slice(1, 4).map(s => { const c = s.split(","); c[5] = c[5] === "1" ? "0" : "1"; return c.join(","); });
  E(`dgNhap(${JSON.stringify([csvD[0]].concat(doi).join("\n"))})`); await sleep(30);
  ok(E(`CDU.dg.mau.filter((m, t) => m.tc !== TRUTH[t]).length`) === 3, "nhập CSV đã gán: cập nhật nhãn theo id");
  chon("cdcCach", "otsu"); await sleep(60);
  ok(/thuộc bản đồ lúc tạo/.test($("cdcDgK").textContent), "đổi ngưỡng sau khi tạo điểm: cảnh báo kết quả đánh giá bản đồ lúc tạo");
  E(`setLang("ru")`); await sleep(100);
  ok(/Оценка точности и площадей/.test($("cdcP").textContent) && /Взаимное смещение/.test($("cdcP").textContent), "tiếng Nga");
  E(`setLang("vi")`); await sleep(50);
  $("cdcDong").click(); await sleep(20); ok(!E("CDU.dgLop") && !E("CDU.lop"), "đóng bảng: gỡ lớp điểm kiểm tra và lớp kết quả");
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
