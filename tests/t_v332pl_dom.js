// Bản 3.32, phần «Phân loại»: kiểm định chéo theo khối không gian đặt cạnh kiểm định ngẫu nhiên, bản đồ độ bất định, lấy mẫu chủ động.
// Dữ liệu giả lập của mk_fixtures.py (ba lớp thành dải dọc), bộ mẫu lưới 63 điểm như t_v27_dom.js.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
(async () => {
  const {w, $, E, sleep, until, errs} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.32", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  const ds = []; [150, 300, 450, 600, 750, 900, 1050].forEach(r => { [[180, "T1"], [300, "T1"], [420, "T1"], [620, "N1"], [750, "N1"], [880, "N1"], [1120, "X1"], [1250, "X1"], [1380, "X1"]].forEach(([c, ma]) => ds.push([r, c, ma])); });
  const P = E(`(() => { const o = []; ${JSON.stringify(ds)}.forEach(([r, c, ma]) => { const ll = CORE.toLL(660000 + c * 10 + 5, 2320000 - r * 10 - 5); o.push({lon: ll[0], lat: ll[1], nhan: {2025: ma}}); }); return o; })()`);
  E(`taoBoTuDiem("mẫu kiểm định khối", [2025], ${JSON.stringify(P)}, {})`); await sleep(100);
  E(`map.fitBounds(L.latLngBounds(VG.xa.flatMap(x => [[x.bl[1], x.bl[0]], [x.bl[3], x.bl[2]]])), {animate: false})`);
  $("bPL").click(); await sleep(300);
  $("plBo").value = E("ST.bo"); $("plNam").value = "2025"; $("plPV").value = "tinh"; $("plPV").onchange(); $("plPP").value = "ecl_mau"; $("plPP").onchange(); $("plK").value = "1";
  $("plDT").querySelectorAll("input").forEach(i => { i.checked = /^s2:/.test(i.value); });
  $("plChay").click(); await until(() => /xong|lỗi/.test($("plTT").textContent), 60000, "phân loại");
  ok(/xong: 63 điểm mẫu, 3 lớp/.test($("plTT").textContent) && E("PL.kq.V.length") === 63 && E("PL.kq.sMau") > 0, "phân loại 63 điểm mẫu, 3 lớp; kết quả giữ véc-tơ đặc trưng của mẫu");

  // ---------- 1. kiểm định chéo theo khối
  ok(!!$("plCV") && /Kiểm định chéo theo khối không gian/.test($("plKDBang").textContent) && !!$("plCvChay"), "thẻ Kiểm định có mục kiểm định chéo theo khối");
  $("plCvB").value = "5"; $("plCvK").value = "3"; $("plCvChay").click(); await sleep(100);
  const CV = E(`(() => { const c = PL.kq.cv; return {k: c.k, B: c.B, nK: c.nKhoi, nN: c.rN.cs.n, nB: c.rB.cs.n, oaN: c.rN.cs.oa, oaB: c.rB.cs.oa, f: c.rB.cs.F.length}; })()`);
  ok(CV.k === 3 && CV.B === 5 && CV.nN === 63 && CV.nB === 63 && CV.f === 3 && CV.nK >= 3, `3 gập, khối 5 km (${CV.nK} khối): ngẫu nhiên OA ${(100 * CV.oaN).toFixed(1)} %, theo khối OA ${(100 * CV.oaB).toFixed(1)} %`);
  ok(/theo khối 5 km/.test($("plCV").textContent) && /F1 vĩ mô/.test($("plCV").textContent) && $("plCV").querySelectorAll("tr").length >= 7, "bảng so sánh: độ chính xác, kappa, F1 vĩ mô, F1 từng lớp");
  const KH = E(`(() => { const K = PL.kq, xy = K.mau.map(m => CORE.to3857(m.p.lon, m.p.lat)), lat = K.mau[0].p.lat, b = DG.khoi(xy, 5000 / Math.cos(lat * Math.PI / 180)), g = DG.chiaKhoi(b, 3, 7), m = new Map(); let ok1 = true;
    b.forEach((q, i) => { if (m.has(q) && m.get(q) !== g[i]) ok1 = false; m.set(q, g[i]); }); return ok1; })()`);
  ok(KH, "mỗi khối nằm trọn trong một gập");
  ok(JSON.parse(w.localStorage.getItem("laymau_hp_plcv_v1")).B === 5, "nhớ cạnh khối");

  // ---------- 2. bản đồ độ bất định
  const o = $("plXem").querySelector('option[value="bd"]');
  ok(o && !o.disabled && /độ bất định/.test(o.textContent), "lựa chọn bản đồ «độ bất định»");
  $("plXem").value = "bd"; $("plXem").onchange ? $("plXem").onchange() : $("plXem").dispatchEvent(new w.Event("change")); await sleep(50); E("plVe()"); await sleep(30);
  const U = E(`(() => { const u = plBatDinh(PL.kq); let n = 0, lo = 1, hi = 0; for (let i = 0; i < u.length; i++) if (u[i] === u[i]) { n++; lo = Math.min(lo, u[i]); hi = Math.max(hi, u[i]); } return {n, lo, hi, cls: PL.kq.chay}; })()`);
  ok(U.n === U.cls && U.lo >= 0 && U.hi <= 1 && /phân vân giữa hai lớp/.test($("plLeg").textContent) && E("!!PL.hien"), `độ bất định trong [${U.lo.toFixed(2)}, ${U.hi.toFixed(2)}] trên ${U.n} điểm ảnh; chú giải và lớp bản đồ`);

  // ---------- 3. lấy mẫu chủ động
  E(`plTab("cb")`); await sleep(20);
  ok(!!$("plCD") && /Lấy mẫu chủ động/.test($("plCB").textContent), "thẻ Cảnh báo có «Lấy mẫu chủ động»");
  const bo0 = E("ST.bo"); $("plCdN").value = "30"; $("plCdNN").value = "20"; $("plCdKc").value = "200"; $("plCdB").click(); await sleep(100);
  const AS = E(`(() => { const b = ST.bo, p = Object.values(ST.diem).filter(q => q.bo === b), cfg = ST.bo_cfg[b], u = plBatDinh(PL.kq), g = PL.kq.g; let gan = 0;
    const xy = p.map(q => CORE.llToPix(g, q.lon, q.lat)); for (let a = 0; a < xy.length; a++) for (let c = a + 1; c < xy.length; c++) if (Math.hypot(xy[a][0] - xy[c][0], xy[a][1] - xy[c][1]) * g.res * Math.cos(p[a].lat * Math.PI / 180) < 199) gan++;
    const uBD = p.filter(q => q.tang === 1).map(q => { const x = CORE.llToPix(g, q.lon, q.lat); return u[Math.floor(x[1]) * g.w + Math.floor(x[0])]; });
    return {b, n: p.length, bd: p.filter(q => q.tang === 1).length, nn: p.filter(q => q.tang === 2).length, cach: cfg.cach, nam: cfg.nam.join(), gan, uMin: Math.min(...uBD)}; })()`);
  ok(AS.b !== bo0 && AS.n === 30 && AS.bd === 24 && AS.nn === 6 && AS.cach === "hoc_chu_dong" && AS.nam === "2025", `tạo bộ «cần gán»: ${AS.n} điểm (${AS.bd} bất định, ${AS.nn} ngẫu nhiên), năm 2025`);
  ok(AS.gan === 0 && AS.uMin > 0.5, `các điểm cách nhau ≥ 200 m; điểm bất định có độ bất định ≥ ${AS.uMin.toFixed(2)}`);

  // ---------- 4. tiếng Nga
  E(`setLang("ru")`); await sleep(120);
  ok(/Пространственная блочная кросс-проверка/.test($("plKDBang").textContent) && /Активный отбор точек/.test($("plCB").textContent) && /неопределённость/.test($("plXem").querySelector('option[value="bd"]').textContent), "tiếng Nga");
  E(`setLang("vi")`); await sleep(50);
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
