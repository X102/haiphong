// Bản 3.28.1: «Ảnh → bản đồ» với khung lớn: chia phần, xử lý lần lượt rồi ghép (thay cho lỗi «quá lớn»).
// Ngưỡng được hạ (A2B_CH) để cảnh tổng hợp của t_v327_dom.js thành 12 phần; ảnh nền ghép theo dải (getImageData giả trả đúng các hàng của dải).
// Kiểm: dòng cỡ ảnh báo số phần; ảnh ghép theo dải trùng từng điểm ảnh với ảnh gốc; kết quả chia phần khớp chạy cả ảnh (tỉ lệ điểm ảnh trùng lớp,
// số khối nhà, độ chính xác từng lớp theo đáp án, nhà nằm vắt qua chỗ nối không bị cắt); ảnh từng bước trên lưới xem trước thu nhỏ; lấy mẫu màu
// không cần S.rgb; xuất GeoTIFF đủ độ phân giải, GeoJSON, CSV, khung bản đồ PNG; số hoá tay chạy lại từ bước 9; nhà mô hình 3.28 vẽ đúng tỉ lệ;
// giới hạn bộ nhớ: báo vượt sức và gợi ý mức phóng; dừng giữa chừng; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang} = require("./trang"), fs = require("fs");
const src = fs.readFileSync(__dirname + "/t_v327_dom.js", "utf8"), canh = new Function("return " + src.slice(src.indexOf("function canh("), src.indexOf("(async () =>")))();
(async () => {
  const {w, $, E, sleep, until} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.28.1", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  const g0 = w.HTMLCanvasElement.prototype.getContext;
  w.__GOI = [];
  w.HTMLCanvasElement.prototype.getContext = function (...a) { const c = g0.apply(this, a);
    return new Proxy(c, {get(t, k) { if (k === "getImageData") return (x, y, aw, ah) => { const I = w.__IMG;
      if (I && w.__STRIP && aw === I.w) { const r0 = w.__ROW; w.__ROW += ah; w.__GOI.push(ah); return {data: I.d.slice(r0 * aw * 4, (r0 + ah) * aw * 4)}; }   // dải: trả đúng các hàng kế tiếp
      if (I && aw === I.w && ah === I.h) return {data: I.d}; return {data: new Uint8ClampedArray(aw * ah * 4)}; }; return t[k]; }, set(t, k, v) { t[k] = v; return true; }}); };
  E(`xbO = async () => ({}); window.__dl = []; { const _d = download; download = (n, t, ty) => { __dl.push(n); _d(n, t, ty); }; } 0`);
  E(`map.setView(map.getCenter(), 16, {animate: false}); 0`); await sleep(30);
  $("bA2B").click(); await sleep(30);
  const chon = (id, v) => { const e = $(id); if (e.type === "checkbox") e.checked = v; else e.value = v; e.dispatchEvent(new w.Event("change")); };
  chon("a2bZ", "16");
  const K = E(`a2bKhung(tgNhinBB(), 16)`), C = canh(K.w, K.h), W = K.w, H = K.h; w.__IMG = {w: W, h: H, d: C.d};
  E(`A2BU.ts = {slic: {k: 900}}; A2BU.o.coGian = false; a2bLuu(); 0`);
  // 1. chạy cả ảnh (ngưỡng mặc định)
  $("a2bChayB").click(); await sleep(20); await until(() => E("!!A2BU.S && !A2BU.chay"), 90000, "chạy cả ảnh");
  const lop1 = Uint8Array.from(E("A2BU.S.lop")), nKhoi1 = E("A2BU.S.dg.khoi.length"), dg1 = E("A2BU.S.dg.khoi.map(d => d.dt).sort((a, b) => b - a)");
  ok(!E("A2BU.S.phan") && !E("A2BU.S.pv") && E("A2BU.S.N") <= E("A2B_CH.toiDa"), `cả ảnh ${W} × ${H}: không chia phần, ${nKhoi1} khối nhà`);
  // 2. hạ ngưỡng: khung thành ảnh lớn
  E(`Object.assign(A2B_CH, {toiDa: 200000, loi: 250, le: 64, xem: 150000, dai: 300000}); a2bCoHien(); 0`);
  const nP = E(`a2bChiaO(${W}, ${H}).length`), ds = E(`a2bChiaO(${W}, ${H})`);
  ok(new RegExp(`sẽ chia thành ${nP} phần`).test($("a2bCo").textContent) && nP >= 9 && !$("a2bCo").classList.contains("a2b-qua"), "dòng cỡ ảnh: " + $("a2bCo").textContent);
  { let phu = new Uint8Array(W * H), trung = 0; for (const o of ds) for (let y = o.cy0; y < o.cy1; y++) for (let x = o.cx0; x < o.cx1; x++) { if (phu[y * W + x]) trung++; phu[y * W + x] = 1; }
    ok(phu.every(v => v) && !trung && ds.every(o => o.x0 <= Math.max(0, o.cx0 - 64) && o.x0 + o.w >= Math.min(W, o.cx1 + 64) && o.w * o.h <= 378 * 378), `lõi ${nP} phần phủ kín ảnh, không chồng nhau; mỗi phần có lề 64 điểm ảnh`); }
  // 3. lấy ảnh theo dải + chạy chia phần
  w.__STRIP = true; w.__ROW = 0; w.__GOI = []; E(`A2BU.anh = null; 0`);
  const t0 = Date.now(); $("a2bChayB").click(); await sleep(20); await until(() => E(`!!A2BU.S && !A2BU.chay && A2BU.S.phan === ${nP}`), 180000, "chạy chia phần");
  const giay = (Date.now() - t0) / 1000; w.__STRIP = false;
  const rg = E("A2BU.anh.rgba"); let khac = 0; for (let i = 0; i < rg.length; i += 7) if (rg[i] !== C.d[i]) khac++;
  ok(w.__GOI.length >= 3 && w.__GOI.reduce((a, b) => a + b, 0) === H && khac === 0, `ảnh nền ghép theo ${w.__GOI.length} dải (${w.__GOI.join(" + ")} = ${H} hàng), trùng từng điểm ảnh với ảnh gốc`);
  ok(new RegExp(nP + " phần").test($("a2bTT").textContent) && new RegExp("Ảnh lớn: chia " + nP + " phần").test($("a2bTom").textContent), "trạng thái và tóm tắt: " + $("a2bTT").textContent);
  const lop2 = E("A2BU.S.lop"); let trung = 0; for (let i = 0; i < W * H; i++) if (lop1[i] === lop2[i]) trung++;
  const dg2 = E("A2BU.S.dg.khoi.map(d => d.dt).sort((a, b) => b - a)");
  ok(trung / (W * H) >= 0.985, `chia phần khớp chạy cả ảnh: ${(100 * trung / (W * H)).toFixed(2)} % điểm ảnh cùng lớp (${giay.toFixed(1)} s)`);
  ok(dg2.length === dg1.length && dg2.slice(0, 5).every((a, i) => Math.abs(a - dg1[i]) / dg1[i] < 0.05), `cùng ${dg2.length} khối nhà; 5 khối lớn nhất lệch diện tích dưới 5 % (${dg2.slice(0, 5).map(Math.round).join(", ")})`);
  { const vat = E(`(() => { const ds = a2bChiaO(A2BU.S.w, A2BU.S.h), bx = new Set(ds.map(o => o.cx1)), by = new Set(ds.map(o => o.cy1)), vq = (vs, b) => [...b].some(x => Math.min(...vs) < x - 5 && Math.max(...vs) > x + 5); return A2BU.S.dg.khoi.filter(d => vq(d.pts.map(p => p[0]), bx) || vq(d.pts.map(p => p[1]), by)).length; })()`);
    ok(vat >= 2, `${vat} khối nhà nằm vắt qua đường nối giữa các phần vẫn là một đa giác liền (bước ⑨–⑪ chạy trên cả ảnh)`); }
  // độ chính xác theo đáp án
  { const exp = Uint8Array.from(C.tr); for (let i = 0; i < W * H; i++) if (C.core[i]) exp[i] = 3; const acc = [];
    for (let k = 0; k < 5; k++) { let n = 0, d = 0; for (let y = 3; y < Math.min(H, 423) - 3; y += 2) for (let x = 3; x < Math.min(W, 643) - 3; x += 2) { const i = y * W + x; if (exp[i] !== k) continue; n++; if (lop2[i] === k) d++; } acc.push(n ? d / n : 1); }
    ok(acc.every(a => a >= 0.9), "độ chính xác từng lớp khi chia phần: " + acc.map(a => (100 * a).toFixed(1) + " %").join(", ")); }
  // 4. ảnh từng bước trên lưới xem trước
  const G = E("(G => ({w: G.w, h: G.h, N: G.N}))(a2bLuoi(A2BU.S))");
  ok(G.w < W && G.h < H && G.N <= 151500 && !E("A2BU.S.rgb") && !!E("A2BU.S.pv"), `lưới xem trước ${G.w} × ${G.h} (ảnh ${W} × ${H}); không giữ ảnh trung gian cỡ lớn`);
  const sai = E(`(() => { A2BU.cv = {}; return A2B_BUOC.map(b => b[0]).filter(k => { const c = a2bVeBuoc(k); return !c || (k !== "1" && (c.width !== ${G.w} || c.height !== ${G.h})); }); })()`);
  ok(sai.length === 0, "mọi ảnh từng bước vẽ trên lưới xem trước" + (sai.length ? ": sai " + sai.join(",") : ""));
  { const cl = E("Array.from(A2BU.S.pv.cl6)"), lw = G.w, lh = G.h; let n = 0, d = 0;
    for (let v = 0; v < lh; v += 3) for (let u = 0; u < lw; u += 3) { const x = Math.min(W - 1, Math.floor((u + 0.5) * W / lw)), y = Math.min(H - 1, Math.floor((v + 0.5) * H / lh)); if (x < 643 && y < 423 && C.tr[y * W + x] === 1 && !C.core[y * W + x]) { n++; if (cl[v * lw + u] === 1) d++; } }
    ok(n > 50 && d / n > 0.9, `ảnh bước ⑥ thu về lấy đúng điểm ảnh của phần: ${(100 * d / n).toFixed(1)} % điểm mái đỏ`); }
  const mau = E(`(() => { const S = A2BU.S, ll = CORE.m2ll(S.g.x0 + 100.5 * S.g.res, S.g.y1 - 80.5 * S.g.res); return a2bMauTai(L.latLng(ll[1], ll[0])); })()`);
  ok(mau && Math.abs(mau.rgb[0] - 182) < 8 && Math.abs(mau.rgb[2] - 85) < 8 && mau.lop === 1, `lấy mẫu màu khi không giữ S.rgb: RGB ${mau && mau.rgb.join(", ")}, luật ${mau && mau.lop}`);
  // 5. xuất
  E(`__dl = []; a2bXuatTif(); a2bXuatGeo(); a2bXuatCSV(); 0`); await sleep(50);
  const kx = E(`(() => { const c = a2bKhungXuat(A2BU.S); return {w: c.width, h: c.height}; })()`);
  ok(E("__dl").length === 3 && /\.tif$/.test(E("__dl")[0]) && /\.geojson$/.test(E("__dl")[1]) && kx.w >= G.w && kx.h > G.h, `xuất GeoTIFF, GeoJSON, CSV; khung bản đồ PNG ${kx.w} × ${kx.h}`);
  ok(E(`(() => { const b = XH.tifGhi({w: A2BU.S.w, h: A2BU.S.h, bands: [A2BU.S.lop], res: A2BU.S.g.res, x0: A2BU.S.g.x0, y1: A2BU.S.g.y1, epsg: 3857, nodata: 255}); return b.length || b.byteLength; })()`) > W * H,
     "GeoTIFF giữ đủ độ phân giải (" + W + " × " + H + ")");
  // 6. số hoá tay: chạy lại từ bước 9 trên kết quả chia phần
  const n9 = E("A2BU.S.dg.khoi.length");
  E(`A2BU.nha.push((() => { const S = A2BU.S, p = (x, y) => CORE.m2ll(S.g.x0 + x * S.g.res, S.g.y1 - y * S.g.res); return [p(700, 600), p(760, 600), p(760, 650), p(700, 650)]; })()); 0`);
  E(`a2bChay(9)`); await sleep(20); await until(() => !E("A2BU.chay"), 60000, "chạy lại bước 9");
  ok(E("A2BU.S.phan") === nP && E("A2BU.S.dg.khoi.length") === n9 + 1 && E("A2BU.S.nTay") === 1, `số hoá tay 1 nhà: chạy lại từ bước 9 trên ảnh lớn, khối nhà ${n9} → ${E("A2BU.S.dg.khoi.length")}`);
  E(`A2BU.nha = []; 0`);
  // 7. nhà mô hình (3.28) vẽ đúng tỉ lệ trên bản đồ thu về
  const ve = E(`(() => { const S = A2BU.S, p = (x, y) => { const l = CORE.m2ll(S.g.x0 + x * S.g.res, S.g.y1 - y * S.g.res); return [l[0], l[1]]; };
    MHU.ds.push({ring: [p(800, 500), p(860, 500), p(860, 560), p(800, 560)], lop: 2, dt: 100, iou: 0.9, kieu: "hcn", nguon: "khung", px: 3600}); A2BU.cv = {};
    const c = a2bVeBuoc("11"), r = {w: c.width, h: c.height}; MHU.ds = []; A2BU.cv = {}; return r; })()`);
  ok(ve.w === G.w && ve.h === G.h, `bản đồ bước ⑪ có nhà mô hình: ${ve.w} × ${ve.h}`);
  // 8. giới hạn bộ nhớ
  E(`A2B_CH.tran = 300000; a2bCoHien(); 0`);
  ok(/vượt sức bộ nhớ máy này \(tối đa khoảng 0.3 triệu điểm ảnh\): chọn mức 1[3-5] hoặc vùng nhỏ hơn/.test($("a2bCo").textContent) && $("a2bCo").classList.contains("a2b-qua"), "vượt bộ nhớ: " + $("a2bCo").textContent);
  E(`A2BU.anh = null; 0`); $("a2bChayB").click(); await sleep(20); await until(() => !E("A2BU.chay"), 10000, "lỗi bộ nhớ");
  ok(/vượt sức bộ nhớ máy này/.test($("a2bTT").textContent) && /chọn mức \d+/.test($("a2bTT").textContent), "chạy khi vượt bộ nhớ: " + $("a2bTT").textContent.slice(0, 110));
  E(`delete A2B_CH.tran; 0`);
  ok(E("a2bTran()") >= 6e6, "giới hạn mặc định theo bộ nhớ máy: " + (E("a2bTran()") / 1e6) + " triệu điểm ảnh");
  // 9. dừng giữa chừng
  w.__STRIP = false; E(`A2BU.anh = null; 0`); w.__IMG = {w: W, h: H, d: C.d}; w.__STRIP = true; w.__ROW = 0;
  $("a2bChayB").click(); await until(() => new RegExp("phần [2-9]/" + nP).test($("a2bTT").textContent), 60000, "đang chạy phần 2"); $("a2bDungB").click();
  await until(() => !E("A2BU.chay"), 20000, "dừng"); w.__STRIP = false;
  ok(/đã dừng/.test($("a2bTT").textContent) && !$("a2bChayB").disabled, "dừng khi đang chạy các phần: " + $("a2bTT").textContent);
  // 10. tiếng Nga
  E(`setLang("ru"); A2B_CH.tran = 300000; a2bCoHien(); 0`); await sleep(20);
  ok(/превышает память этого устройства/.test($("a2bCo").textContent), "ru: " + $("a2bCo").textContent);
  E(`delete A2B_CH.tran; a2bCoHien(); 0`);
  ok(new RegExp("будет разбито на " + nP + " частей").test($("a2bCo").textContent), "ru: " + $("a2bCo").textContent);
  E(`setLang("vi"); 0`);
  xong();
})().catch(e => { console.error(e); process.exit(1); });
