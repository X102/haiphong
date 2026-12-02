// Bản 3.28: mô hình EdgeTAM trong trình duyệt (mục «🧠 Mô hình EdgeTAM» của bảng «Ảnh → bản đồ»).
// Không tải mô hình thật: Worker giả (mhGoi) trả mặt nạ dựng từ đáp án của cảnh tổng hợp (t_v327_dom.js), tải tệp giả (mhTai).
// Kiểm: mô tả thiết bị và kế hoạch theo từng hồ sơ máy (GPU f16, CPU, điện thoại, không SIMD), cảnh báo; tải có bộ nhớ đệm (lần hai
// đọc từ máy, có tiến độ); nạp; khung -> nhà mái đỏ đúng vị trí và diện tích; điểm (nhấp bắt trước Leaflet, không kích hoạt công cụ
// nhấp khác) -> nhà mái xanh; dùng lại ô đã mã hoá; GPU trả NaN -> tự chuyển CPU; tự tách nhà cả ảnh (đủ 5 nhà, không trùng nhà đã có);
// đưa vào khối nhà; GeoJSON có «nha_mo_hinh»; bản đồ PNG vẽ được; bỏ nhà cuối, xoá hết; dừng; đóng bảng; tiếng Nga.
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang"), fs = require("fs");
const src = fs.readFileSync(__dirname + "/t_v327_dom.js", "utf8"), canh = new Function("return " + src.slice(src.indexOf("function canh("), src.indexOf("(async () =>")))();
(async () => {
  const {w, $, E, sleep, key, until, errs, blobs, docBlob} = moTrang({geoman: true});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  ok(E("VERSION").localeCompare("3.28", undefined, {numeric: true}) >= 0, "bản " + E("VERSION"));
  ok(E("typeof MH === 'object' && typeof MH.keHoach === 'function' && typeof mhNap === 'function'"), "lõi mh_core.js và giao diện v328 đã nạp");
  // ảnh nền giả như bài thử 3.27
  const g0 = w.HTMLCanvasElement.prototype.getContext;
  w.HTMLCanvasElement.prototype.getContext = function (...a) { const c = g0.apply(this, a);
    return new Proxy(c, {get(t, k) { if (k === "getImageData") return (x, y, aw, ah) => { const I = w.__IMG; if (I && aw === I.w && ah === I.h) return {data: I.d}; return {data: new Uint8ClampedArray(aw * ah * 4)}; }; return t[k]; }, set(t, k, v) { t[k] = v; return true; }}); };
  E(`xbO = async () => ({}); window.__dl = []; { const _d = download; download = (n, t, ty) => { __dl.push(n); _d(n, t, ty); }; } 0`);
  E(`map.setView(map.getCenter(), 16, {animate: false}); 0`); await sleep(30);
  $("bA2B").click(); await sleep(30);
  const P = $("a2bP");
  ok(!!$("mhW") && !!$("mhNapB") && !!$("mhKhungB") && !!$("mhDiemB") && !!$("mhTuB") && P.contains($("mhW")) && $("mhW").compareDocumentPosition($("a2bKQ")) & 4, "mục «🧠 Mô hình EdgeTAM» nằm trong bảng, trước phần kết quả");
  // hồ sơ thiết bị
  const hoSo = async (tb, chon) => { E(`MHU.tb = ${JSON.stringify(tb)}; MHU.o.chon = "${chon || "tu"}"; 0`); await E("mhKeHoach()"); return {tb: $("mhTB").textContent, kh: $("mhKH").textContent, canh: $("mhCanh").querySelectorAll("div").length, nap: $("mhNapB").disabled}; };
  let h = await hoSo({simd: true, gpu: {f16: true, fallback: false, maxBuf: 2 ** 31, vendor: "intel", arch: "gen-12lp"}, cores: 20, mem: 8, mobile: false});
  ok(/GPU intel gen-12lp \(WebGPU, f16\)/.test(h.tb) && /20 luồng CPU/.test(h.tb) && /GPU \(WebGPU\): mã hoá fp32, giải mã fp16/.test(h.kh) && /59 MB/.test(h.kh) && h.canh === 0, "máy có WebGPU: " + h.kh.slice(0, 90));
  h = await hoSo({simd: true, gpu: {f16: true, fallback: false, maxBuf: 2 ** 31}, cores: 8}, "cpu");
  ok(/CPU \(WebAssembly, 1 luồng\): mã hoá fp16, giải mã int8/.test(h.kh) && /34 MB/.test(h.kh), "chọn CPU: " + h.kh.slice(0, 80));
  h = await hoSo({simd: true, gpu: null, mobile: true, mem: 2, saveData: true}, "tu");
  ok(/không có WebGPU/.test(h.tb) && /điện thoại/.test(h.tb) && h.canh === 3 && /5–15 s/.test(h.kh), `điện thoại không WebGPU, 2 GB, tiết kiệm dữ liệu: CPU, ${h.canh} cảnh báo, 5–15 s mỗi ô`);
  h = await hoSo({simd: false, gpu: null}, "tu");
  ok(/WebAssembly SIMD/.test(h.kh) && h.nap && $("mhKhungB").disabled, "trình duyệt không có SIMD: báo rõ, khoá các nút");
  // tải có bộ nhớ đệm
  E(`window.__kho = {}; window.caches = {open: async () => ({match: async u => __kho[u] ? {arrayBuffer: async () => __kho[u].slice(0)} : undefined, put: async (u, r) => { __kho[u] = await r.arrayBuffer(); }}), delete: async () => { __kho = {}; return true; }};
     window.Response = class { constructor(b) { this.b = b; } async arrayBuffer() { return this.b; } };
     window.__fetch = 0; window.fetch = async u => { __fetch++; const b = new Uint8Array(1000).fill(7).buffer; return {ok: true, status: 200, headers: {get: () => "1000"}, body: null, arrayBuffer: async () => b}; }; 0`);
  const t1 = await E(`(async () => { const s = []; const a = await mhTai("https://x/y.onnx", (n, t) => s.push([n, t])); const b = await mhTai("https://x/y.onnx"); return {a: a.tuMay, b: b.tuMay, n: a.buf.byteLength, f: __fetch, s: s.length}; })()`);
  ok(t1.a === false && t1.b === true && t1.n === 1000 && t1.f === 1 && t1.s >= 1, "tải tệp: lần đầu qua mạng (có tiến độ), lần sau đọc từ bộ nhớ đệm, không tải lại");
  await E(`mhXoaMay()`); ok(Object.keys(E("__kho")).length === 0 && /đã xoá/.test($("mhTT").textContent), "xoá mô hình đã lưu trong máy");
  // Worker giả: mặt nạ dựng từ đáp án (nhãn từng nhà) của cảnh tổng hợp
  E(`mhTai = async (u, tien) => { if (tien) tien(10, 10); return {buf: new ArrayBuffer(8), tuMay: false}; };
     window.__enc = 0; window.__dec = 0; window.__nan = false; window.__cham = 0;
     mhGoi = async (m) => { if (m.op === "init") return {ok: true}; if (m.op === "giai") return {ok: true};
       if (m.op === "enc") { __enc++; return {ok: true, ms: 5, nan: __nan ? 3 : 0}; }
       if (m.op === "dec") { __dec++; if (window.__cham) await new Promise(r => setTimeout(r, __cham)); const o = MHU.cua, pred = new Float32Array(3 * 65536).fill(-4), L = window.__NHAN, W = A2BU.anh.w;
         let lab = 0, hop = null; if (m.box.length) hop = [m.box[0] * o.w / 1024 + o.x0, m.box[1] * o.h / 1024 + o.y0, m.box[2] * o.w / 1024 + o.x0, m.box[3] * o.h / 1024 + o.y0];
         else { const x = Math.floor(m.pts[0] * o.w / 1024 + o.x0), y = Math.floor(m.pts[1] * o.h / 1024 + o.y0); lab = L[y * W + x]; }
         for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const x = Math.floor((i + 0.5) * o.w / 256 + o.x0), y = Math.floor((j + 0.5) * o.h / 256 + o.y0);
           const v = hop ? (x >= hop[0] && x < hop[2] && y >= hop[1] && y < hop[3]) : (lab && L[y * W + x] === lab); if (v) pred[65536 + j * 256 + i] = 4; }
         return {ok: true, ms: 3, iou: lab || hop ? [0.4, 0.93, 0.6] : [0.3, 0.5, 0.4], pred}; } }; 0`);
  // trước khi có ảnh: báo cần chạy trước
  await hoSo({simd: true, gpu: {f16: true, fallback: false, maxBuf: 2 ** 31, vendor: "intel"}, cores: 8, mobile: false}, "tu");
  $("mhKhungB").click(); await sleep(10); ok(!E("MHU.ve") && /Lấy ảnh và chạy/.test(w.document.getElementById("msgs").textContent), "chưa có ảnh: nút Khung báo cần «Lấy ảnh và chạy» trước");
  // chạy «Ảnh → bản đồ» trên cảnh tổng hợp
  const chon = (id, v) => { const e = $(id); if (e.type === "checkbox") e.checked = v; else e.value = v; e.dispatchEvent(new w.Event("change")); };
  chon("a2bZ", "16"); const K = E(`a2bKhung(tgNhinBB(), 16)`), C = canh(K.w, K.h); w.__IMG = {w: K.w, h: K.h, d: C.d};
  { const tr = C.tr, nha = new Uint8Array(K.w * K.h); for (let i = 0; i < tr.length; i++) nha[i] = tr[i] >= 1 && tr[i] <= 3 ? 1 : 0; const Lb = E("A2B").nhan(nha, K.w, K.h, true); w.__NHAN = Lb.L; ok(Lb.n === 5, "đáp án: 5 nhà trong cảnh"); }
  E(`A2BU.ts = {slic: {k: 900}}; A2BU.o.coGian = false; a2bLuu(); 0`);
  $("a2bChayB").click(); await sleep(20); await until(() => E("!!A2BU.S && !A2BU.chay"), 60000, "chạy ảnh → bản đồ");
  // điện thoại: hỏi trước khi tải; từ chối thì không tải; đồng ý thì tải từ nguồn thay thế trong cau_hinh.json (mo_hinh_goc)
  E(`window.__url = []; { const _t = mhTai; mhTai = async (u, tien) => { __url.push(u); return _t(u, tien); }; }
     window.__hoi = []; window.__dongY = false; window.confirm = s => { __hoi.push(s); return __dongY; }; SITE.mo_hinh_goc = "https://guong.example/onnx/"; 0`);
  await hoSo({simd: true, gpu: null, mobile: true, mem: 4, cores: 8}, "tu");
  const r0 = await E("mhNap()");
  ok(r0 === false && !E("MHU.san") && E("__hoi.length") === 1 && /34 MB/.test(E("__hoi[0]")) && E("__url.length") === 0, "điện thoại: hỏi trước khi tải (34 MB); từ chối thì không tải gì");
  E(`__dongY = true; 0`); const r1 = await E("mhNap()"), us = E("__url");
  ok(r1 === true && E("MHU.kh.ep") === "wasm" && E("__hoi.length") === 2 && us.length === 7 && us.filter(u => u.startsWith("https://guong.example/onnx/vision_encoder_fp16.onnx")).length === 2 && us.some(u => u === "https://guong.example/onnx/prompt_encoder_mask_decoder_int8.onnx_data") && us.filter(u => /onnxruntime-web@1\.31\.1\/dist\/ort\.wasm\.min\.js\?gp=328$/.test(u)).length === 1,
     "đồng ý: tải 7 tệp (ONNX Runtime Web CPU, mã hoá fp16, giải mã int8), mô hình lấy từ nguồn thay thế trong cau_hinh.json");
  E(`delete SITE.mo_hinh_goc; if (MHU.w) MHU.w.terminate(); MHU.w = null; MHU.san = false; MHU.emb = null; 0`);
  await hoSo({simd: true, gpu: {f16: true, fallback: false, maxBuf: 2 ** 31, vendor: "intel"}, cores: 8, mobile: false}, "tu");
  // nạp
  await E("mhNap()");
  ok(E("MHU.san") && E("MHU.kh.ep") === "webgpu" && /đã nạp mô hình \(GPU/.test($("mhTT").textContent) && $("mhNapB").disabled && /Đã nạp/.test($("mhNapB").textContent) && $("mhTien").hidden, "nạp mô hình (giả): " + $("mhTT").textContent);
  // khung quanh nhà mái đỏ thứ nhất (40..160 × 40..120)
  const m2 = E("mhM2(A2BU.anh)");
  let n1 = await E(`mhNhaTu({hop: [40, 40, 161, 121]})`);
  ok(n1 && n1.lop === 1 && n1.kieu === "hcn" && n1.ring.length === 4 && Math.abs(n1.dt - 121 * 81 * m2) < 0.05 * 121 * 81 * m2 && n1.nguon === "khung" && E("MHU.ds.length") === 1 && E("__enc") === 1,
     `khung: 1 nhà mái đỏ, hình chữ nhật 4 đỉnh, ${n1 && n1.dt} m² (khung ${(121 * 81 * m2).toFixed(0)} m²), mã hoá 1 lần`);
  await until(() => !E("A2BU.chay"), 20000, "chạy lại sau khi thêm nhà");
  ok(E("a2bNhaPx(A2BU.anh).length") === 1 && !!E("MHU.lop") && E("MHU.lop.getLayers().length") === 1 && /1 nhà từ mô hình/.test($("mhSo").textContent), "nhà mô hình vào khối nhà (a2bNhaPx), vẽ lên bản đồ, đếm 1 nhà");
  // điểm: nhấp vào mái xanh (350..470 × 40..110) -> bắt trước Leaflet
  E(`window.__mapClick = 0; map.on("click", () => __mapClick++); 0`);
  $("mhDiemB").click(); ok(E("MHU.diem") && $("mhDiemB").classList.contains("on"), "bật chế độ điểm");
  const ll = E(`(q => L.latLng(q[1], q[0]))(CORE.m2ll(A2BU.anh.g.x0 + 410.5 * A2BU.anh.g.res, A2BU.anh.g.y1 - 75.5 * A2BU.anh.g.res))`), cp = E(`map.latLngToContainerPoint(${JSON.stringify(ll)})`);
  const pane = w.document.querySelector(".leaflet-map-pane"); pane.dispatchEvent(new w.MouseEvent("click", {bubbles: true, cancelable: true, clientX: cp.x, clientY: cp.y}));
  await until(() => E("MHU.ds.length") === 2 && !E("MHU.dangChay"), 10000, "nhà từ điểm");
  const n2 = E("MHU.ds[1]");
  ok(n2.lop === 2 && n2.nguon === "diem" && Math.abs(n2.dt - 121 * 71 * m2) < 0.08 * 121 * 71 * m2 && E("__mapClick") === 0 && E("__enc") === 1,
     `điểm: nhà mái xanh ${n2.dt} m²; nhấp không lọt xuống các công cụ nhấp khác của bản đồ; dùng lại ô đã mã hoá (vẫn 1 lần mã hoá)`);
  $("mhDiemB").click(); ok(!E("MHU.diem"), "tắt chế độ điểm");
  await until(() => !E("A2BU.chay"), 20000, "chạy lại");
  // GPU trả NaN -> chuyển CPU
  E(`window.__nan = true; MHU.emb = null; 0`); await E(`(async () => { const I = A2BU.anh; const p = mhMaHoa(I, {x0: 0, y0: 0, w: 300, h: 300}).catch(e => e.message); await new Promise(r => setTimeout(r, 30)); window.__nan = false; return p; })()`);
  await until(() => E("MHU.san") && E("MHU.kh.ep") === "wasm", 5000, "chuyển CPU");
  ok(E("MHU.kh.ep") === "wasm" && E("MHU.o.chon") === "cpu" && E("MHU.kh.dec") === "prompt_encoder_mask_decoder_int8", "GPU trả đặc trưng NaN: tự chuyển sang CPU (mã hoá fp16, giải mã int8) và nhớ lựa chọn");
  // tự tách nhà cả ảnh
  E(`window.__dec = 0; window.__enc = 0; MHU.o.dtMax = 1e6; 0`);   // cảnh tổng hợp ở mức 16: «nhà» rộng hàng chục nghìn m²
  await E("mhTuTach()");
  const ds = E("MHU.ds"), moi = ds.slice(2);
  ok(ds.length === 5 && moi.every(n => n.nguon === "tu_dong" && n.iou === 0.93) && moi.map(n => n.lop).sort().join() === "1,1,3" && E("__enc") >= 1,
     `tự tách: thêm ${moi.length} nhà (mái ${moi.map(n => n.lop).join(", ")}), không trùng 2 nhà đã có; ${E("__dec")} lần giải mã, ${E("__enc")} lần mã hoá; ${$("mhTT").textContent}`);
  const kho = moi.find(n => n.lop === 3);
  ok(kho && Math.abs(kho.dt - 161 * 131 * m2) < 0.06 * 161 * 131 * m2, `nhà mái sáng có lõi lẫn màu đường: mô hình lấy trọn ${kho && kho.dt} m² (≈ ${(161 * 131 * m2).toFixed(0)} m²)`);
  await until(() => !E("A2BU.chay"), 30000, "chạy lại sau tự tách");
  ok(E("a2bNhaPx(A2BU.anh).length") === 5 && E("MHU.lop.getLayers().length") === 5, "5 nhà vào khối nhà và lên bản đồ");
  // xuất
  $("a2bXGeo").click(); await sleep(10);
  const gj = JSON.parse(await docBlob(blobs[blobs.length - 1])), mh = gj.features.filter(f => f.properties.lop === "nha_mo_hinh");
  ok(mh.length === 5 && mh.every(f => f.properties.mo_hinh === "EdgeTAM" && f.properties.dien_tich_m2 > 0 && ["do", "xanh", "sang"].includes(f.properties.mai) && f.geometry.coordinates[0].length >= 5),
     "GeoJSON: 5 đa giác «nha_mo_hinh» (mái, diện tích m², IoU dự đoán, nguồn, kiểu hình)");
  ok(E("(() => { A2BU.cv = {}; const c = a2bVeBuoc('11'); return !!c && c.width === A2BU.S.w; })()"), "bản đồ bước 11 vẽ được cùng nhà mô hình");
  // bỏ nhà cuối, xoá hết
  $("mhBoB").click(); await sleep(10); ok(E("MHU.ds.length") === 4, "bỏ nhà vừa thêm");
  await until(() => !E("A2BU.chay"), 20000, "chạy lại");
  // dừng giữa chừng
  E(`window.__cham = 40; MHU.ds = []; 0`); await until(() => !E("A2BU.chay"), 20000, "chờ");
  const p = E("mhTuTach()"); await sleep(150); $("mhDungB").click(); await p;
  ok(/đã dừng/.test($("mhTT").textContent) && !E("MHU.dangChay") && E("MHU.ds.length") < 5, "dừng tự tách giữa chừng: " + $("mhTT").textContent);
  E(`window.__cham = 0; 0`); await until(() => !E("A2BU.chay"), 20000, "chờ");
  $("mhXoaB").click(); await sleep(10); ok(E("MHU.ds.length") === 0 && $("mhSo").textContent === "", "xoá mọi nhà từ mô hình");
  // tiếng Nga
  E(`setLang("ru")`); await sleep(20);
  ok(/Модель EdgeTAM/.test($("mhW").querySelector("summary").textContent) && /Выделить здания/.test($("mhTuB").textContent) && /(3\.28)/.test(E("I18N.ru.__html.helpBody")), "tiếng Nga: mục mô hình, nút, trợ giúp");
  E(`setLang("vi")`); await sleep(10);
  // đóng bảng
  $("mhDiemB").click(); $("bA2B").click(); await sleep(10);
  ok(P.hidden && !E("MHU.diem") && !E("MHU.lop"), "đóng bảng: tắt chế độ điểm, gỡ lớp nhà mô hình");
  ok(errs.length === 0, loiJS(errs));
  xong();
})();
