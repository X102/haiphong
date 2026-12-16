// Bản 3.26: bằng chứng ảnh vệ tinh trước – sau cho vùng biến động. Cảnh giả lập của t_v323_dom.js (NDVI một phần ba bên trái tụt bậc
// 0.8 -> 0.3 giữa 15/05 và 15/06/2020; B8 = 3000, B4 theo NDVI, các băng khác 1000; mây theo điểm ảnh), tìm cảnh lọc đúng khoảng ngày.
// Kiểm: ô tích chọn vùng, nút, hộp thoại tự xem trước; mốc quanh thời điểm = đúng hai ngày quan sát 15/05 và 15/06/2020; mặt nạ vùng trên
// khung ảnh khớp diện tích vùng; kênh đỏ (B4) trong vùng tăng mạnh, ngoài vùng gần như không đổi; đổi tổ hợp băng (hồng ngoại màu giả, tự
// chọn) và chỉ số chỉ vẽ lại, không đọc thêm ảnh; NDVI trong vùng trước ≈ 0.8, sau ≈ 0.3; mốc đầu – cuối kỳ (ảnh tổng hợp năm); hai ngày
// tự chọn; Esri Wayback chọn theo ngày chụp (bản 3.36; giả lập tilemap và lớp siêu dữ liệu): bỏ qua bản phát hành lại ảnh cũ dưới mã ô mới,
// «SAU?» khi chỉ có ảnh chụp giữa hai ngày quan sát, ô sau trống khi không có ảnh chụp sau thay đổi, lùi về ngày phát hành khi không đọc được
// siêu dữ liệu; xuất PNG; ZIP kèm GeoTIFF và CSV; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
(async () => {
  const {w, $, E, sleep, key, until, errs, blobs, docBlob} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.26", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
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
  ok(!!$("hqBoNuoc") && $("hqBoNuoc").checked && $("hqNuocNg").value === "50" && $("hqVbdMuc").value === "vua" && $("hqVbdMin").value === "0.05" && $("hqTG").checked && !!w.document.querySelector('#hqP [data-htab="vbd"]'),
     "ô mới: không tính mặt nước ổn định (mặc định bật, ≥ 50 %), vùng biến động vừa + mạnh, ≥ 0.05 ha, lưu chuỗi theo ngày; thẻ «Vùng biến động»");
  const dat = (id, v) => { $(id).value = String(v); $(id).dispatchEvent(new w.Event("change")); };
  dat("hqVung", "tinh"); dat("hqLuoi", "300"); dat("hqA", 2019); dat("hqB", 2021);
  $("hqChay").click(); await until(() => /xong/.test($("hqTT").textContent) || /lỗi/.test($("hqTT").textContent), 60000, "tính hồi quy");
  ok(/xong: 3 năm, 3 kỳ · 36 cảnh dùng được/.test($("hqTT").textContent), "trạng thái: " + $("hqTT").textContent);

  dat("hqKy", "2019-2020"); E(`hqTab("vbd")`); await sleep(400);
  await until(() => E(`!!hqVbdDS(HQ.kq, hqKyDang()).ds[0].tg`), 5000, "thời điểm vùng 1");
  const tin = () => [...$("msgs").children].map(d => d.textContent).slice(-1)[0] || "";
  // Esri Wayback giả lập: trước 02/09/2020 là ô của bản 29/03/2017 (chụp 02/11/2016); từ 02/09/2020 Esri phát hành lại CÙNG lần chụp đó
  // dưới mã ô mới (bản 2018-12-12 giả); từ 09/06/2021 mới có lần chụp mới (WBCHUP). Thay đổi giữa 15/05 và 15/06/2020.
  E(`window.WBMOI = "2021-06-09"; window.WBPH = "2020-09-02"; window.WBCHUP = "2021-05-20"; window.WBLOI = false;
     timCha = async (rel, c) => { const q = REL.find(x => String(x[1]) === String(rel)), d = q ? q[0] : ""; return {r: d >= WBMOI ? 48376 : d >= WBPH ? 13045 : 5205, o: oCha(c, 0), k: 0}; };
     wbChup = async (rel, lon, lat, z) => { if (WBLOI) return undefined; const q = REL.find(x => String(x[1]) === String(rel)), d = q ? q[0] : "";
       return {ngay: d >= WBMOI ? WBCHUP : "2016-11-02", res: 0.5, nguon: "Maxar"}; };
     xbAnh = async () => { const c = document.createElement("canvas"); c.width = c.height = 256; return c; }; 0`);

  // ---------- 1. chọn vùng, mở hộp thoại
  const N0 = E(`(() => { const e = $("hqVbd"); return {th: !!e.querySelector("#hqBcAll"), cb: e.querySelectorAll("tr[data-vid] [data-bc]").length, rows: e.querySelectorAll("tr[data-vid]").length, b: (e.querySelector("[data-vbdbc]") || {}).textContent}; })()`);
  ok(N0.th && N0.cb === N0.rows && N0.rows > 0 && /Bằng chứng ảnh/.test(N0.b), `bảng: ô tích ở ${N0.cb}/${N0.rows} dòng, ô chọn tất cả, nút «${N0.b}»`);
  const cb = $("hqVbd").querySelector('[data-bc="1"]'); cb.checked = true; cb.dispatchEvent(new w.Event("change")); await sleep(20);
  ok(/1 vùng chọn/.test($("hqVbd").querySelector("[data-vbdbc]").textContent) && E("HQV.chon") !== 1 || /1 vùng chọn/.test($("hqVbd").querySelector("[data-vbdbc]").textContent), "tích dòng 1: nút ghi «(1 vùng chọn)»");
  $("hqVbd").querySelector("[data-vbdbc]").click(); await sleep(50);
  ok(!!$("dlgBCA") && $("dlgBCA").open && !!$("bcaNg") && $("bcaNg").value === "s2" && $("bcaTo").value === "that" && $("bcaMoc").value === "tg", "hộp thoại mở: nguồn s2 (theo hồi quy), tổ hợp màu thật, mốc quanh thời điểm biến động");
  await until(() => E("!!BCA.S && !BCA.chay"), 30000, "xem trước");

  // ---------- 2. mốc ảnh, khung, mặt nạ
  const S1 = E(`(() => { const S = BCA.S, g = S.g, ra = CORE.rowArea(g); let n = 0, a = 0; for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (S.mat[j * g.w + i]) { n++; a += ra[j]; }
    return {cach: S.Mo.cach, n0: S.Ms[0] && S.Ms[0].ngay, n1: S.Ms[1] && S.Ms[1].ngay, fv0: S.Ms[0].fv, fv1: S.Ms[1].fv, ha: S.d.ha, haM: a / 1e4, w: g.w, h: g.h, nM: n, nb: S.Ms[0].B.length}; })()`);
  ok(S1.cach === "tg" && S1.n0 === "2020-05-15" && S1.n1 === "2020-06-15" && S1.fv0 > 0.8 && S1.fv1 > 0.8 && S1.nb === 10,
     `quanh thời điểm biến động: trước ${S1.n0}, sau ${S1.n1} (đúng hai ngày quan sát kề thay đổi), vùng không mây ${(100 * S1.fv0).toFixed(0)} % / ${(100 * S1.fv1).toFixed(0)} %, đủ 10 băng`);
  ok(S1.w <= 500 && S1.h <= 500 && Math.abs(S1.haM - S1.ha) < 0.06 * S1.ha, `khung ${S1.w} × ${S1.h} điểm ảnh; mặt nạ vùng trên khung ảnh ${S1.haM.toFixed(1)} ha ≈ diện tích vùng ${S1.ha.toFixed(1)} ha`);
  const RGB = o => E(`(() => { const S = BCA.S, ke = bcaKenh(Object.assign({}, BCA.o, ${JSON.stringify(o)}), S.ng), kq = bcaKeo(S.Ms, S.ng, ke, BCA.o), N = S.g.w * S.g.h, m = S.mat;
    const c = GS_CS.find(x => x.id === "NDVI"), v = S.Ms.map(M => bcaCSRGBA(M, S.ng, c).v), A = kq.map(q => bcaRGBA(q, N));
    let sD = 0, nD = 0, sK = 0, nK = 0, s0 = 0, s1 = 0, nI = 0;
    for (let i = 0; i < N; i++) { if (!A[0][i * 4 + 3] || !A[1][i * 4 + 3] || v[0][i] !== v[0][i] || v[1][i] !== v[1][i]) continue; const dr = A[1][i * 4] - A[0][i * 4], dv = v[1][i] - v[0][i];
      if (m[i]) { s0 += A[0][i * 4]; s1 += A[1][i * 4]; nI++; }
      if (m[i] && dv < -0.3) { sD += dr; nD++; } else if (Math.abs(dv) < 0.05) { sK += Math.abs(dr); nK++; } }
    return {ke: ke.nhan, rIn: [s0 / nI, s1 / nI], dDoi: sD / nD, dKhong: sK / nK, nD, nK, chung: JSON.stringify(kq[0].keo) === JSON.stringify(kq[1].keo)}; })()`);
  const R1 = RGB({});
  ok(R1.ke === "B4-B3-B2" && R1.chung && R1.dDoi > 30 && R1.dKhong < 3 && R1.nD > 1000 && R1.nK > 1000,
     `màu thật, kéo giãn chung cho hai ảnh: điểm ảnh của vùng có NDVI giảm > 0.3 tăng đỏ trung bình ${R1.dDoi.toFixed(1)}/255 (${R1.nD} điểm ảnh); điểm ảnh NDVI không đổi lệch ${R1.dKhong.toFixed(2)}/255 (${R1.nK} điểm ảnh)`);
  // ---------- 3. đổi tổ hợp, chỉ số: chỉ vẽ lại
  const doc0 = E("GEN.doc"), chon = (id, v) => { $(id).value = v; $(id).dispatchEvent(new w.Event("change")); };
  chon("bcaTo", "hong"); await sleep(50);
  ok(E("BCA.R && BCA.R.hang.to_hop") === "B8-B4-B3" && E("GEN.doc") === doc0 && !!$("bcaCv") && E("$('bcaCv').width") > 400, "đổi sang hồng ngoại màu giả B8-B4-B3: vẽ lại ngay, không đọc thêm ảnh");
  chon("bcaTo", "tu"); await sleep(30); ok(!$("bcaRGB").hidden, "tự chọn: hiện ô R, G, B");
  chon("bcaR", "B12"); chon("bcaG", "B8"); chon("bcaB", "B4"); await sleep(30);
  ok(E("BCA.R.hang.to_hop") === "B12-B8-B4" && E("GEN.doc") === doc0, "tự chọn R = B12, G = B8, B = B4: vẽ lại, không đọc thêm ảnh");
  const CS = E(`(() => { const S = BCA.S, c = GS_CS.find(x => x.id === "NDVI"), N = S.g.w * S.g.h, v = S.Ms.map(M => bcaCSRGBA(M, S.ng, c).v), tb = a => { let s = 0, n = 0; for (let i = 0; i < N; i++) if (S.mat[i] && a[i] === a[i]) { s += a[i]; n++; } return s / n; }; return [tb(v[0]), tb(v[1])]; })()`);
  chon("bcaTo", "cs"); await sleep(30);
  ok(Math.abs(CS[0] - 0.8) < 0.08 && Math.abs(CS[1] - 0.3) < 0.08 && E("BCA.R.hang.to_hop") === "NDVI" && E("GEN.doc") === doc0, `chỉ số NDVI theo thang màu: trong vùng trước ${CS[0].toFixed(3)}, sau ${CS[1].toFixed(3)}`);
  chon("bcaTo", "that"); await sleep(30);

  // ---------- 4. Esri Wayback
  const WB = E(`(() => { const S = BCA.S; return S.wb ? {tc: S.wb.truoc.chup, t: S.wb.truoc.ban, sc: S.wb.sau.chup, s: S.wb.sau.ban, kieu: S.wb.sau.kieu, moi: S.wb.sau.moi, cv: !!S.wb.truoc.cv && !!S.wb.sau.cv,
    theo: S.wb.theoChup, nh: bcaNhanWB(S, 1).join(" | ")} : null; })()`);
  ok(WB && WB.theo && WB.tc === "2016-11-02" && WB.t === "2017-03-29" && WB.sc === "2021-05-20" && WB.s === "2021-06-09" && WB.kieu === "sau" && WB.moi && WB.cv && /chụp 20\/05\/2021/.test(WB.nh),
     `Esri Wayback theo ngày chụp: trước = chụp ${WB && WB.tc} (bản ${WB && WB.t}); sau = chụp ${WB && WB.sc} (bản ${WB && WB.s}); nhãn «${WB && WB.nh}»`);
  const PH = await E(`(async () => { BCA.tok++; const S = BCA.S, R = await bcaWBph(S.g, "2020-05-15", "2020-06-15", 420, BCA.tok); return R.sau.ban; })()`);
  ok(typeof PH === "string" && PH !== "2021-06-09", `cách cũ (theo ngày phát hành) chọn ô «sau» là bản phát hành lại ảnh cũ ${PH}; cách mới bỏ qua bản này`);

  // ---------- 5. đầu – cuối kỳ; hai ngày tự chọn
  chon("bcaMoc", "nam"); await sleep(30); $("bcaXemB").click(); await sleep(50); await until(() => E("!!BCA.S && !BCA.chay && BCA.S.Mo.cach === 'nam'"), 60000, "ảnh tổng hợp năm");
  const NA = E(`(() => { const S = BCA.S; return {l: S.Ms.map(M => M && M.loai), y: S.Ms.map(M => M && M.nam)}; })()`), R2 = RGB({});
  ok(NA.l.join() === "nam,nam" && NA.y.join() === "2019,2020" && R2.rIn[1] > R2.rIn[0] + 15 && R2.dDoi > 15, `đầu – cuối kỳ: ảnh tổng hợp (trung vị) năm ${NA.y.join(" và ")}; kênh đỏ trong vùng ${R2.rIn[0].toFixed(0)} → ${R2.rIn[1].toFixed(0)}`);
  chon("bcaMoc", "tu"); await sleep(30); $("bcaD1").value = "2019-03-10"; $("bcaD2").value = "2021-03-20"; $("bcaCua").value = "10"; $("bcaCua").dispatchEvent(new w.Event("change"));
  $("bcaXemB").click(); await sleep(50); await until(() => E("!!BCA.S && !BCA.chay && BCA.S.Mo.cach === 'tu'"), 30000, "hai ngày tự chọn");
  ok(E("BCA.S.Ms.map(M => M.ngay).join()") === "2019-03-15,2021-03-15", "hai ngày tự chọn 10/03/2019 và 20/03/2021 (± 10 ngày): cảnh 15/03/2019 và 15/03/2021");
  // chỉ có ảnh chụp giữa hai ngày quan sát
  E(`WBCHUP = "2020-06-01"; WBC_NHO.clear(); 0`); chon("bcaMoc", "tg"); await sleep(30); $("bcaXemB").click(); await sleep(50); await until(() => E("!!BCA.S && !BCA.chay && BCA.S.Mo.cach === 'tg'"), 30000, "xem lại (giữa)");
  const GI = E(`(() => { const S = BCA.S; return {k: S.wb.sau.kieu, c: S.wb.sau.chup, moi: S.wb.sau.moi, nh: bcaNhanWB(S, 1).join(" | ")}; })()`);
  ok(GI.k === "giua" && GI.c === "2020-06-01" && GI.moi === false && /SAU\?/.test(GI.nh) && /chưa rõ trước hay sau/.test(GI.nh), `chỉ có ảnh chụp 01/06/2020 (giữa 15/05 và 15/06): ô sau «${GI.nh}»`);
  // không có ảnh chụp sau thay đổi
  E(`WBMOI = "9999"; 0`); $("bcaXemB").click(); await sleep(50); await until(() => E("!!BCA.S && !BCA.chay && BCA.S.Mo.cach === 'tg'"), 30000, "xem lại (không có)");
  const KH = E(`(() => { const S = BCA.S, tr = bcaTrongWB(S); return {k: S.wb.sau.kieu, cv: !!S.wb.sau.cv, moi: S.wb.sau.moi, ban: S.wb.truoc.ban, mn: S.wb.moiNhat, tr: tr && tr[1] && tr[1].join(" | ")}; })()`);
  ok(KH.k === "khong" && !KH.cv && KH.moi === false && KH.ban === "2017-03-29" && KH.mn === "2016-11-02" && /không có ảnh chụp sau thay đổi/.test(KH.tr) && /02\/11\/2016/.test(KH.tr),
     `không có ảnh chụp sau thay đổi: ô sau để trống, ghi «${KH.tr}»`);

  // ---------- 6. xuất
  let nb = blobs.length; $("bcaXuat").click(); await until(() => blobs.length > nb, 20000, "PNG");
  ok(blobs[blobs.length - 1].type === "image/png" && E("GEN.doc") > doc0 && /đã xuất bằng chứng ảnh của 1 vùng/.test(tin()), "xuất một vùng: tệp PNG (dùng ảnh đã đọc khi xem trước)");
  const docTr = E("GEN.doc"); $("bcaTif").checked = true; $("bcaTif").dispatchEvent(new w.Event("change"));
  nb = blobs.length; $("bcaXuat").click(); await until(() => blobs.length > nb, 20000, "ZIP");
  const z = blobs[blobs.length - 1], u8 = await new Promise(okk => { const fr = new w.FileReader(); fr.onload = () => okk(new Uint8Array(fr.result)); fr.readAsArrayBuffer(z); }), ten = []; let csv = "", tif0 = null;
  for (let p = 0; p + 30 < u8.length && u8[p] === 0x50 && u8[p + 1] === 0x4b && u8[p + 2] === 3 && u8[p + 3] === 4;) {
    const dv = new DataView(u8.buffer, u8.byteOffset + p), len = dv.getUint32(18, true), nl = dv.getUint16(26, true), xl = dv.getUint16(28, true), n = new TextDecoder().decode(u8.subarray(p + 30, p + 30 + nl)), d0 = p + 30 + nl + xl;
    ten.push(n); if (/\.csv$/.test(n)) csv = new TextDecoder().decode(u8.subarray(d0, d0 + len)); if (/truoc_2020-05-15\.tif$/.test(n)) tif0 = u8.subarray(d0, d0 + 4); p = d0 + len; }
  ok(z.type === "application/zip" && ten.some(n => /^vung1_giam_2019-2020_bang_chung\.png$/.test(n)) && ten.some(n => /_truoc_2020-05-15\.tif$/.test(n)) && ten.some(n => /_sau_2020-06-15\.tif$/.test(n)) &&
     ten.some(n => /_wayback_truoc_chup_2016-11-02\.tif$/.test(n)) && !ten.some(n => /_wayback_sau_/.test(n)) && ten.includes("bang_chung.csv") && tif0 && tif0[0] === 0x49 && tif0[1] === 0x49 && tif0[2] === 42 && E("GEN.doc") === docTr,
     "ZIP kèm GeoTIFF: " + ten.join(", "));
  const dc = csv.replace(/^﻿/, "").split(/\r?\n/), cot = dc[0].split(","), r1 = Object.fromEntries(cot.map((c, k) => [c, dc[1].split(",")[k]]));
  ok(r1.id === "1" && r1.truoc === "2020-05-15" && r1.sau === "2020-06-15" && r1.cach_chon === "tg" && r1.to_hop === "B4-B3-B2" && r1.wayback_truoc === "2017-03-29" && r1.wayback_moi === "0" &&
     r1.wayback_chup_truoc === "2016-11-02" && r1.wayback_chup_sau === "" && r1.wayback_sau_kieu === "khong", `CSV: ${dc[1].slice(0, 160)}`);
  // không đọc được siêu dữ liệu: lùi về cách chọn theo ngày phát hành, ghi rõ trên hình
  E(`WBLOI = true; WBMOI = "2021-06-09"; WBC_NHO.clear(); 0`); $("bcaXemB").click(); await sleep(50); await until(() => E("!!BCA.S && !BCA.chay && BCA.S.Mo.cach === 'tg'"), 30000, "xem lại (lỗi siêu dữ liệu)");
  const LO = E(`(() => { const S = BCA.S; return {theo: S.wb && S.wb.theoChup, s: S.wb && S.wb.sau.ban, nh: bcaNhanWB(S, 0).join(" | ")}; })()`);
  ok(LO.theo === false && /ngày chụp chưa rõ/.test(LO.nh), `không đọc được ngày chụp: lùi về ngày phát hành (sau = bản ${LO.s}), nhãn «${LO.nh}»`);
  E(`WBLOI = false; 0`);

  // ---------- 7. chi tiết vùng, tiếng Nga
  $("bcaDong").click(); await sleep(30);
  $("hqVbd").querySelector('tr[data-vid="1"]').click(); await sleep(80);
  ok(!!$("hqVbdCT").querySelector("[data-vctbc]"), "chi tiết vùng có nút «🖼 Bằng chứng ảnh»");
  E(`setLang("ru")`); await sleep(100); E(`hqTab("vbd")`); await sleep(200);
  $("hqVbd").querySelector("[data-vbdbc]").click(); await sleep(50);
  ok(/Космические снимки до и после изменения/.test($("dlgBCA").textContent) && /Комбинация каналов/.test($("dlgBCA").textContent) && /Естественные цвета/.test($("bcaTo").textContent), "tiếng Nga: hộp thoại");
  await until(() => E("!BCA.chay"), 30000, "xem trước (ru)"); $("bcaDong").click();
  E(`setLang("vi")`); await sleep(50);
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
