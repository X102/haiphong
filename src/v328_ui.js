/* =============================== BẢN 3.28: MÔ HÌNH EDGETAM TRONG TRÌNH DUYỆT (TÁCH TỪNG NHÀ) =============================== */
/* Theo báo cáo «Mô hình phân đoạn mã nguồn mở cho ảnh vệ tinh độ phân giải cao» (02/12/2026): mô hình nhỏ họ SAM chạy ngay trong
   trình duyệt để thay việc số hoá tay và tách các mái liền kề mà luật màu gộp làm một. Em đo ba ứng viên có bản ONNX công khai
   (SlimSAM-77, MobileSAM, EdgeTAM) trên ảnh Esri thật của Hải Phòng và chọn EdgeTAM (Meta, Apache-2.0): mã hoá 0,27 s trên GPU,
   1,5 s trên CPU một luồng, nhanh nhất ở cả hai đường. Mô hình chạy trong Web Worker nên bản đồ không bị đơ.
   Theo thiết bị: WebGPU (máy tính, Android mới, iOS mới) -> mã hoá fp32 + giải mã fp16/fp32 trên GPU; không có WebGPU hoặc bộ điều
   hợp dự phòng -> CPU (WASM SIMD) với mã hoá fp16 + giải mã int8, tệp nhỏ nhất. Đặc trưng có NaN (trình điều khiển GPU lỗi) thì tự
   chuyển sang CPU. Tải lần đầu có tiến độ, lưu trong Cache Storage để lần sau và khi mất mạng vẫn dùng được; điện thoại và chế độ
   tiết kiệm dữ liệu phải xác nhận trước khi tải. Ba cách dùng trong bảng «Ảnh → bản đồ»: khung (kéo một khung quanh nhà),
   điểm (chạm vào mái), tự tách nhà trong cả ảnh (lưới điểm trên vùng mái của luật màu, tham lam theo vùng đã phủ). Nhà tách được
   có lớp mái theo màu, đa giác hình chữ nhật hoặc Douglas–Peucker, diện tích m², được đưa vào khối nhà, vẽ riêng từng căn trên
   bản đồ PNG và xuất GeoJSON. */
const MHU = {o: Object.assign({chon: "tu", buocM: 6, nguong: 0.72, hien: true, dtMin: 12, dtMax: 20000}, ls("laymau_hp_mh_v1") || {}), tb: null, kh: null, w: null, san: false, nap: false, tok: 0,
  emb: null, cua: null, ds: [], lop: null, ve: false, diem: false, n: 0, cho: {}, dangChay: false, msEnc: null, tuMay: null, loi: null};
const MH_CACHE = "hp-mohinh-v1", MH_MAU = {1: "#E4B6A0", 2: "#B0C4E6", 3: "#D8D3CC"}, MH_MAI = {1: "do", 2: "xanh", 3: "sang"};
function mhCH(k) { return (typeof CFG !== "undefined" && CFG[k]) || (typeof SITE !== "undefined" && SITE && SITE[k]) || ""; }   // nguồn mô hình thay thế: cau_hinh.json (mo_hinh_goc, mo_hinh_ort)
function mhLuu() { ls("laymau_hp_mh_v1", MHU.o); }
function mhTT(s) { MHU.tt = s || ""; const e = document.getElementById("mhTT"); if (e) e.textContent = MHU.tt; }
function mhTien(f) { const e = document.getElementById("mhTien"); if (e) { e.hidden = f == null; if (f != null) e.firstChild.style.width = Math.round(100 * Math.max(0, Math.min(1, f))) + "%"; } }
const MH_WORKER = `let RT = null, S = {}, emb = null;
onmessage = async (ev) => { const d = ev.data, id = d.id; try {
  if (d.op === "init") { importScripts(d.ortJs); RT = self.ort; RT.env.wasm.numThreads = d.threads || 1; RT.env.wasm.wasmPaths = {mjs: d.ortMjs, wasm: "x.wasm"}; RT.env.wasm.wasmBinary = d.wasmBinary;
    for (const k of ["E", "D"]) { const m = d[k]; S[k] = await RT.InferenceSession.create(new Uint8Array(m.model), {executionProviders: [d.ep], externalData: [{path: m.extTen, data: new Uint8Array(m.ext)}]}); }
    postMessage({id, ok: true, gpu: !!(self.navigator && self.navigator.gpu)}); return; }
  if (d.op === "enc") { const t = performance.now(), o = await S.E.run({pixel_values: new RT.Tensor("float32", d.px, [1, 3, 1024, 1024])}); emb = {}; let nan = 0;
    for (const k of S.E.outputNames) { const a = await o[k].getData(); for (let i = 0; i < a.length; i += 997) if (!(a[i] === a[i]) || Math.abs(a[i]) === Infinity) nan++; emb[k] = new RT.Tensor("float32", a, o[k].dims); }
    postMessage({id, ok: true, ms: performance.now() - t, nan}); return; }
  if (d.op === "dec") { const f = Object.assign({}, emb, {input_points: new RT.Tensor("float32", d.pts, [1, 1, d.pts.length / 2, 2]), input_labels: new RT.Tensor("int64", BigInt64Array.from(d.lab, x => BigInt(x)), [1, 1, d.lab.length]),
      input_boxes: new RT.Tensor("float32", d.box, [1, d.box.length / 4, 4])});
    const t = performance.now(), o = await S.D.run(f), iou = Array.from(await o.iou_scores.getData()), pred = Float32Array.from(await o.pred_masks.getData());
    postMessage({id, ok: true, ms: performance.now() - t, iou, pred}, [pred.buffer]); return; }
  if (d.op === "giai") { for (const k in S) { try { await S[k].release(); } catch (e) {} } S = {}; emb = null; postMessage({id, ok: true}); return; }
} catch (e) { postMessage({id, err: String(e && e.message || e)}); } };`;

/* ---------------- thiết bị, kế hoạch ---------------- */
function mhSimd() { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } }
async function mhThietBi() {
  const nv = navigator, tb = {simd: typeof WebAssembly !== "undefined" && mhSimd(), mem: nv.deviceMemory, cores: nv.hardwareConcurrency, saveData: !!(nv.connection && nv.connection.saveData),
    mobile: (typeof isMobile === "function" && isMobile()) || /Android|iPhone|iPad|Mobile/i.test(nv.userAgent || ""), coi: !!self.crossOriginIsolated, gpu: null};
  try { if (nv.gpu) { const a = await nv.gpu.requestAdapter(); if (a) { const inf = a.info || {}; tb.gpu = {f16: a.features.has("shader-f16"), fallback: !!(inf.isFallbackAdapter || a.isFallbackAdapter), maxBuf: a.limits.maxBufferSize, vendor: inf.vendor || "", arch: inf.architecture || ""}; } } } catch (e) { tb.gpu = null; }
  return tb;
}
function mhMoTaTB(tb) {
  const p = [];
  p.push(tb.gpu ? T("GPU {v} (WebGPU{f})", {v: [tb.gpu.vendor, tb.gpu.arch].filter(Boolean).join(" ") || "?", f: tb.gpu.f16 ? ", f16" : ""}) + (tb.gpu.fallback ? " · " + T("bộ điều hợp dự phòng") : "") : T("không có WebGPU"));
  if (tb.cores) p.push(T("{n} luồng CPU", {n: tb.cores})); if (tb.mem) p.push(T("bộ nhớ ≈ {n} GB", {n: tb.mem}));
  p.push(tb.mobile ? T("điện thoại / máy tính bảng") : T("máy tính")); return p.join(" · ");
}
function mhMoTaKH(kh) {
  if (!kh.ok) return T("Trình duyệt này không có WebAssembly SIMD nên không chạy được mô hình; hãy dùng Chrome, Edge, Firefox hoặc Safari bản mới.");
  const mb = n => (n / 1e6).toFixed(0), s = kh.ep === "webgpu" ? T("GPU (WebGPU): mã hoá fp32, giải mã {d}", {d: /fp16/.test(kh.dec) ? "fp16" : "fp32"}) : T("CPU (WebAssembly, {n} luồng): mã hoá fp16, giải mã int8", {n: kh.luong});
  return T("Sẽ chạy: {s}. Tải lần đầu ≈ {mb} MB (mô hình {mh} MB), các lần sau đọc từ máy. Mỗi ô ảnh 1024 × 1024 mất khoảng {a}–{b} s, mỗi nhà thêm 0,1–0,2 s.", {s, mb: mb(kh.byte), mh: mb(kh.byteMH), a: String(kh.giay[0]).replace(".", ","), b: String(kh.giay[1]).replace(".", ",")});
}
const MH_CANH = {khong_gpu: "Máy không có WebGPU dùng được: chạy bằng CPU.", bo_nho: "Bộ nhớ máy thấp (≤ 2 GB): nên đóng bớt thẻ, dùng khung hoặc điểm thay cho tự tách.",
  tiet_kiem: "Trình duyệt đang bật tiết kiệm dữ liệu: trang sẽ hỏi trước khi tải mô hình.", dt_cpu: "Trên điện thoại không có WebGPU, mô hình chạy bằng CPU: nên dùng khung hoặc điểm; tự tách cả ảnh có thể mất vài phút."};
async function mhKeHoach() { if (!MHU.tb) MHU.tb = await mhThietBi(); MHU.kh = MH.keHoach(MHU.tb, MHU.o.chon); mhVeTT(); return MHU.kh; }

/* ---------------- tải có bộ nhớ đệm, nạp vào Worker ---------------- */
async function mhTai(url, tien) {
  let c = null;
  try { c = await caches.open(MH_CACHE); const r = await c.match(url); if (r) { const b = await r.arrayBuffer(); if (tien) tien(b.byteLength, b.byteLength); return {buf: b, tuMay: true}; } } catch (e) { c = null; }
  const r = await fetch(url, {mode: "cors"}); if (!r.ok) throw new Error(T("không tải được {u} (HTTP {s})", {u: url.split("/").pop().replace(/\?.*/, ""), s: r.status}));
  let buf; const tong = +r.headers.get("content-length") || 0;
  if (r.body && r.body.getReader) { const rd = r.body.getReader(), parts = []; let n = 0;
    for (;;) { const x = await rd.read(); if (x.done) break; parts.push(x.value); n += x.value.length; if (tien) tien(n, tong); }
    const u8 = new Uint8Array(n); let o = 0; for (const p of parts) { u8.set(p, o); o += p.length; } buf = u8.buffer; }
  else { buf = await r.arrayBuffer(); if (tien) tien(buf.byteLength, tong || buf.byteLength); }
  try { if (c) await c.put(url, new Response(buf.slice(0))); } catch (e) { /* hết chỗ: vẫn dùng được, lần sau tải lại */ }
  return {buf, tuMay: false};
}
function mhGoi(msg, tr) {
  return new Promise(ok => { if (!MHU.w) { ok({err: "chưa nạp mô hình"}); return; } const id = ++MHU.n; MHU.cho[id] = ok; MHU.w.postMessage(Object.assign({id}, msg), tr || []); });
}
async function mhNap(epBuoc) {
  if (MHU.san || MHU.nap) return MHU.san; const kh = epBuoc ? MH.keHoach(MHU.tb, epBuoc) : await mhKeHoach(); if (!kh.ok) { mhTT(mhMoTaKH(kh)); return false; }
  if (!epBuoc && (MHU.tb.mobile || MHU.tb.saveData) && !(await mhCoTrongMay(kh)) && !confirm(T("Tải mô hình EdgeTAM khoảng {mb} MB (một lần, sau đó lưu trong máy)?", {mb: (kh.byte / 1e6).toFixed(0)}))) return false;
  MHU.nap = true; MHU.loi = null; mhVeTT(); const t0 = Date.now();
  try {
    const O = mhCH("mo_hinh_ort") || MH.ORT, G = mhCH("mo_hinh_goc") || MH.HF, E = MH.urlMH(kh.enc, G), D = MH.urlMH(kh.dec, G);
    const ds = [[O + kh.rt.js + "?gp=328", "js"], [O + kh.rt.mjs + "?gp=328", "mjs"], [O + kh.rt.wasm + "?gp=328", "wasm"], [E.model, "em"], [E.ext, "ee"], [D.model, "dm"], [D.ext, "de"]];
    const da = {}, tong = kh.byte, kq = {}; let tuMay = true;
    for (const [u, k] of ds) { const r = await mhTai(u, n => { da[k] = n; const s = Object.values(da).reduce((a, b) => a + b, 0); mhTien(s / tong); mhTT(T("tải mô hình: {a} / {b} MB", {a: (s / 1e6).toFixed(1), b: (tong / 1e6).toFixed(0)})); });
      kq[k] = r.buf; tuMay = tuMay && r.tuMay; }
    mhTien(null); mhTT(T("khởi động mô hình…"));
    const td = new TextDecoder(), bl = b => URL.createObjectURL(new Blob([td.decode(b)], {type: "text/javascript"}));
    if (MHU.w) MHU.w.terminate();
    MHU.w = new Worker(URL.createObjectURL(new Blob([MH_WORKER], {type: "text/javascript"}))); MHU.cho = {};
    MHU.w.onmessage = e => { const c = MHU.cho[e.data.id]; if (c) { delete MHU.cho[e.data.id]; c(e.data); } };
    MHU.w.onerror = e => { Object.values(MHU.cho).forEach(c => c({err: e.message || "worker"})); MHU.cho = {}; };
    const r = await mhGoi({op: "init", ortJs: bl(kq.js), ortMjs: bl(kq.mjs), wasmBinary: kq.wasm, ep: kh.ep, threads: kh.luong,
      E: {model: kq.em, ext: kq.ee, extTen: E.extTen}, D: {model: kq.dm, ext: kq.de, extTen: D.extTen}}, [kq.wasm, kq.em, kq.ee, kq.dm, kq.de]);
    if (r.err) throw new Error(r.err);
    MHU.kh = kh; MHU.san = true; MHU.tuMay = tuMay; MHU.emb = null; MHU.nap = false;
    mhTT(T("đã nạp mô hình ({e}, {s} s{m})", {e: kh.ep === "webgpu" ? "GPU" : "CPU", s: ((Date.now() - t0) / 1000).toFixed(1), m: tuMay ? ", " + T("đọc từ máy") : ""})); mhVeTT(); return true;
  } catch (e) {
    MHU.nap = false; if (MHU.w) { MHU.w.terminate(); MHU.w = null; } mhTien(null);
    if (kh.ep === "webgpu") { mhTT(T("GPU không khởi động được ({e}): chuyển sang CPU", {e: String(e.message || e).slice(0, 80)})); return mhNap("cpu"); }
    MHU.loi = String(e.message || e); mhTT(T("lỗi nạp mô hình: {e}", {e: MHU.loi})); mhVeTT(); return false;
  }
}
async function mhCoTrongMay(kh) { try { const c = await caches.open(MH_CACHE), G = mhCH("mo_hinh_goc") || MH.HF; return !!(await c.match(MH.urlMH(kh.enc, G).ext)) && !!(await c.match(MH.urlMH(kh.dec, G).ext)); } catch (e) { return false; } }
async function mhXoaMay() { try { await caches.delete(MH_CACHE); } catch (e) { /* không có Cache Storage */ } mhTT(T("đã xoá mô hình lưu trong máy")); }

/* ---------------- mã hoá ô, giải mã gợi ý, nhà ---------------- */
function mhAnhOK() { const I = A2BU.anh; if (!I || !I.g) { msg(T("bấm «📷 Lấy ảnh» (ảnh nền có toạ độ) trước, rồi mới dùng mô hình"), "wa", 4500); return null; } if (!I.__mh) I.__mh = Date.now() + Math.random(); return I; }
function mhCuaCho(I, bx) {                                // ô ≤ 1024 điểm ảnh quanh khung gợi ý [x0, y0, x1, y1]
  const cw = Math.min(I.w, 1024), ch = Math.min(I.h, 1024), bw = bx[2] - bx[0], bh = bx[3] - bx[1];
  if (bw > cw * 0.9 || bh > ch * 0.9) { const s = Math.max(bw, bh) * 1.15, w = Math.min(I.w, Math.ceil(s)), h = Math.min(I.h, Math.ceil(s));
    return {x0: Math.max(0, Math.min(I.w - w, Math.round((bx[0] + bx[2] - w) / 2))), y0: Math.max(0, Math.min(I.h - h, Math.round((bx[1] + bx[3] - h) / 2))), w, h}; }
  if (MHU.cua && MHU.emb === I.__mh + ":" + [MHU.cua.x0, MHU.cua.y0, MHU.cua.w, MHU.cua.h].join()) { const c = MHU.cua, le = 24;   // dùng lại ô đã mã hoá nếu khung nằm gọn bên trong
    if (bx[0] >= c.x0 + (c.x0 ? le : 0) && bx[1] >= c.y0 + (c.y0 ? le : 0) && bx[2] <= c.x0 + c.w - (c.x0 + c.w < I.w ? le : 0) && bx[3] <= c.y0 + c.h - (c.y0 + c.h < I.h ? le : 0)) return c; }
  return {x0: Math.max(0, Math.min(I.w - cw, Math.round((bx[0] + bx[2]) / 2 - cw / 2))), y0: Math.max(0, Math.min(I.h - ch, Math.round((bx[1] + bx[3]) / 2 - ch / 2))), w: cw, h: ch};
}
async function mhMaHoa(I, o) {
  const key = I.__mh + ":" + [o.x0, o.y0, o.w, o.h].join(); if (MHU.emb === key) return;
  const px = MH.chuanBi(I.rgba, I.w, I.h, o.x0, o.y0, o.w, o.h), r = await mhGoi({op: "enc", px}, [px.buffer]);
  if (r.err) throw new Error(r.err);
  if (r.nan) { if (MHU.kh.ep === "webgpu") { mhTT(T("GPU trả đặc trưng lỗi (NaN): chuyển sang CPU")); await mhDoiCPU(); return mhMaHoa(I, o); } throw new Error(T("đặc trưng ảnh lỗi (NaN)")); }
  MHU.emb = key; MHU.cua = o; MHU.msEnc = r.ms;
}
async function mhDoiCPU() { if (MHU.w) { MHU.w.terminate(); MHU.w = null; } MHU.san = false; MHU.emb = null; MHU.o.chon = "cpu"; mhLuu(); await mhNap("cpu"); }
async function mhGiaiMa(I, o, diem, nhan, hop) {
  const pts = new Float32Array(diem.length * 2); diem.forEach((p, i) => { const q = MH.toaDo(p[0] + 0.5, p[1] + 0.5, o); pts[2 * i] = q[0]; pts[2 * i + 1] = q[1]; });
  let box = new Float32Array(0); if (hop) { const a = MH.toaDo(hop[0], hop[1], o), b = MH.toaDo(hop[2], hop[3], o); box = Float32Array.from([a[0], a[1], b[0], b[1]]); }
  const r = await mhGoi({op: "dec", pts, lab: nhan, box}); if (r.err) throw new Error(r.err); return r;
}
function mhM2(I) { return Math.pow(I.g.res * Math.cos(I.lat * Math.PI / 180), 2); }
function mhNhaTuMat(I, o, r, seed, nguon, Tco) {            // kết quả giải mã -> nhà (hoặc null); Tco: thành phần đã tính sẵn
  const b = MH.chonMat(r.iou), T0 = Tco || MH.thanhPhan(MH.matNa(r.pred, b, o.w, o.h), o.w, o.h, seed ? seed[0] - o.x0 : null, seed ? seed[1] - o.y0 : null);
  if (!T0 || T0.n < 20) return null;
  const D = MH.daGiacNha(T0, A2BU.ts); if (!D) return null;
  const lop = MH.lopMau(I.rgba, I.w, T0, o.x0, o.y0, 1, 1), ring = D.pts.map(p => a2bLL(I.g, p[0] + o.x0, p[1] + o.y0));
  return {nha: {ring, lop, dt: +(T0.n * mhM2(I)).toFixed(1), iou: +r.iou[b].toFixed(3), kieu: D.kieu, nguon, px: T0.n}, T: T0, iou: r.iou[b]};
}
async function mhNhaTu(goiY) {                              // goiY: {diem: [[x, y]], hop: [x0, y0, x1, y1]} theo điểm ảnh của ảnh
  const I = mhAnhOK(); if (!I) return null; if (!MHU.san && !(await mhNap())) return null;
  const bx = goiY.hop || [goiY.diem[0][0] - 1, goiY.diem[0][1] - 1, goiY.diem[0][0] + 1, goiY.diem[0][1] + 1], o = mhCuaCho(I, bx), t0 = Date.now();
  mhTT(T("mô hình đang xử lý…")); await mhMaHoa(I, o);
  const r = await mhGiaiMa(I, o, goiY.diem || [], (goiY.diem || []).map(() => 1), goiY.hop || null);
  const seed = goiY.diem ? goiY.diem[0] : [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2], k = mhNhaTuMat(I, o, r, seed, goiY.hop ? "khung" : "diem");
  if (!k) { mhTT(T("mô hình không tìm thấy đối tượng ở đây")); return null; }
  MHU.ds.push(k.nha); mhTT(T("thêm 1 nhà: {a} m², IoU dự đoán {i} ({s} s)", {a: k.nha.dt, i: k.nha.iou, s: ((Date.now() - t0) / 1000).toFixed(1)})); mhSauDoi(); return k.nha;
}
async function mhTuTach() {
  const I = mhAnhOK(); if (!I) return; const S = A2BU.S && A2BU.S.I === I ? A2BU.S : null;   // 3.29: chưa chạy luật màu thì gợi ý theo mặt nạ mái nhanh
  if (!MHU.san && !(await mhNap())) return;
  const tok = ++MHU.tok, w = I.w, h = I.h, N = w * h, m = Math.sqrt(mhM2(I)), buoc = Math.max(8, Math.round(MHU.o.buocM / m)), roof = new Uint8Array(N), cov = new Int32Array(N);
  if (S) for (let i = 0; i < N; i++) roof[i] = (S.khoi[i] || S.mai[1][i] || S.mai[2][i] || S.mai[3][i]) && (!S.vung || S.vung[i]) ? 1 : 0;
  else { MHU.dangChay = true; mhVeTT();
    try { roof.set(await a2bMaiNhanh(I, f => { mhTien(f); mhTT(T("mặt nạ mái nhanh làm gợi ý (chưa chạy luật màu): {p} %", {p: Math.round(100 * f)})); })); }
    catch (e) { MHU.dangChay = false; mhTien(null); mhVeTT(); mhTT(T("lỗi mô hình: {e}", {e: String(e.message || e)})); return; }
    mhTien(null); if (tok !== MHU.tok) { MHU.dangChay = false; mhVeTT(); return; } }
  const daCo = MHU.ds.map(n => [n.ring.map(q => { const p = CORE.to3857(q[0], q[1]); return [(p[0] - I.g.x0) / I.g.res, (I.g.y1 - p[1]) / I.g.res]; })]);
  if (daCo.length) { const M0 = A2B.toDaGiac(daCo, w, h); for (let i = 0; i < N; i++) if (M0[i]) cov[i] = -2; }
  const os = MH.chiaO(w, h), diem = MH.luoiDiem(roof, w, h, buoc), theoO = os.map(() => []);
  diem.forEach(p => theoO[MH.oChua(os, p[0], p[1])].push(p));
  const dtMin = MHU.o.dtMin / (m * m), dtMax = MHU.o.dtMax / (m * m), t0 = Date.now(); let goi = 0, them = 0, xong = 0;   // diện tích một nhà (m²) -> điểm ảnh
  MHU.dangChay = true; mhVeTT();
  try {
    for (let k = 0; k < os.length; k++) { const o = os[k], ds = theoO[k]; if (!ds.length) continue;
      if (tok !== MHU.tok) break; mhTT(T("tự tách nhà: mã hoá ô {i}/{n}…", {i: k + 1, n: os.length})); await mhMaHoa(I, o);
      for (const p of ds) { xong++; if (tok !== MHU.tok) break; const i0 = p[1] * w + p[0]; if (cov[i0]) continue;
        goi++; if (goi % 8 === 0) { mhTien(xong / diem.length); mhTT(T("tự tách nhà: {n} nhà, {g} lần giải mã, ô {i}/{m}", {n: them, g: goi, i: k + 1, m: os.length})); mhVeLop(); await new Promise(q => setTimeout(q, 0)); if (tok !== MHU.tok) break; }
        const r = await mhGiaiMa(I, o, [p], [1], null), b = MH.chonMat(r.iou);
        const danh = v => { const rr = buoc >> 1; for (let y = Math.max(0, p[1] - rr); y <= Math.min(h - 1, p[1] + rr); y++) for (let x = Math.max(0, p[0] - rr); x <= Math.min(w - 1, p[0] + rr); x++) if (!cov[y * w + x]) cov[y * w + x] = v; };
        if (r.iou[b] < MHU.o.nguong) { danh(-1); continue; }
        const R = MH.matNa(r.pred, b, o.w, o.h), T0 = MH.thanhPhan(R, o.w, o.h, p[0] - o.x0, p[1] - o.y0);
        const boMat = () => { for (let y = 0; y < T0.h; y++) for (let x = 0; x < T0.w; x++) if (T0.m[y * T0.w + x]) { const g = (y + T0.y0 + o.y0) * w + x + T0.x0 + o.x0; if (!cov[g]) cov[g] = -1; } };   // cả đối tượng bị loại: khỏi gợi ý lại
        if (!T0) { danh(-1); continue; } if (T0.n < dtMin || T0.n > dtMax) { boMat(); continue; }
        let nr = 0, nc = 0; for (let y = 0; y < T0.h; y++) for (let x = 0; x < T0.w; x++) if (T0.m[y * T0.w + x]) { const g = (y + T0.y0 + o.y0) * w + x + T0.x0 + o.x0; if (roof[g]) nr++; if (cov[g] > 0 || cov[g] === -2) nc++; }
        if (nr / T0.n < 0.5 || nc / T0.n > 0.3) { boMat(); continue; }
        const kq = mhNhaTuMat(I, o, r, p, "tu_dong", T0); if (!kq) { danh(-1); continue; }
        const id = MHU.ds.length + 1; for (let y = 0; y < T0.h; y++) for (let x = 0; x < T0.w; x++) if (T0.m[y * T0.w + x]) { const g = (y + T0.y0 + o.y0) * w + x + T0.x0 + o.x0; if (cov[g] <= 0) cov[g] = id; }
        MHU.ds.push(kq.nha); them++;
      }
    }
    mhTT((tok !== MHU.tok ? T("đã dừng") + ": " : "") + T("tự tách xong: thêm {n} nhà sau {g} lần giải mã, {s} s", {n: them, g: goi, s: ((Date.now() - t0) / 1000).toFixed(1)}));
  } catch (e) { mhTT(T("lỗi mô hình: {e}", {e: String(e.message || e)})); }
  finally { MHU.dangChay = false; mhTien(null); mhSauDoi(); }
}
function mhSauDoi() { mhVeLop(); mhVeTT(); if (A2BU.S && !A2BU.chay) a2bChay(9); else if (typeof a2bKQ === "function") a2bKQ(); if (typeof a2bkDoi === "function") a2bkDoi("mh"); }

/* ---------------- tích hợp với «Ảnh → bản đồ» ---------------- */
const _a2bNhaPx328 = a2bNhaPx;
a2bNhaPx = function (I) { const r = _a2bNhaPx328(I); if (!I.g || !MHU.ds.length) return r;
  return r.concat(MHU.ds.map(n => [n.ring.map(q => { const p = CORE.to3857(q[0], q[1]); return [(p[0] - I.g.x0) / I.g.res, (I.g.y1 - p[1]) / I.g.res]; })])); };   // đỉnh là tâm điểm ảnh biên (toạ độ liên tục)
const _a2bBanDo328 = a2bBanDo;
a2bBanDo = function (S) { const c = _a2bBanDo328(S); if (!S.g || !MHU.ds.length) return c; const x = c.getContext("2d"); if (!x) return c; const kx = c.width / S.w, ky = c.height / S.h;   // bản đồ ảnh lớn đã thu về lưới xem trước
  MHU.ds.forEach(n => { x.beginPath(); n.ring.forEach((q, j) => { const p = CORE.to3857(q[0], q[1]), px = (p[0] - S.g.x0) / S.g.res * kx, py = (S.g.y1 - p[1]) / S.g.res * ky; if (j) x.lineTo(px, py); else x.moveTo(px, py); });
    x.closePath(); x.fillStyle = MH_MAU[n.lop] || MH_MAU[3]; x.fill(); x.strokeStyle = A2B_MAU.vienNha; x.lineWidth = 1; x.stroke(); });
  return c; };
const _a2bDacTrung328 = a2bDacTrung;
function mhDacTrung() { return MHU.ds.map((n, i) => ({type: "Feature", geometry: {type: "Polygon", coordinates: [n.ring.concat([n.ring[0]])]}, properties: {lop: "nha_mo_hinh", stt: i + 1, mai: MH_MAI[n.lop], dien_tich_m2: n.dt, iou_du_doan: n.iou, kieu: n.kieu === "hcn" ? "hinh_chu_nhat" : "douglas_peucker", nguon: n.nguon, mo_hinh: "EdgeTAM"}})); }
a2bDacTrung = function (S) { return _a2bDacTrung328(S).concat(mhDacTrung()); };
function mhVeLop() {
  if (MHU.lop) { map.removeLayer(MHU.lop); MHU.lop = null; }
  const P = document.getElementById("a2bP"); if (!MHU.ds.length || !MHU.o.hien || !P || P.hidden) return;
  MHU.lop = L.geoJSON({type: "FeatureCollection", features: MHU.ds.map((n, i) => ({type: "Feature", geometry: {type: "Polygon", coordinates: [n.ring.concat([n.ring[0]])]}, properties: Object.assign({stt: i + 1}, n)}))},
    {pmIgnore: true, style: f => ({color: "#3d2f27", weight: 1.2, fillColor: MH_MAU[f.properties.lop], fillOpacity: 0.75}),
     onEachFeature: (f, l) => l.bindTooltip(`${T("nhà")} ${f.properties.stt} · ${f.properties.dt} m² · IoU ${f.properties.iou}`, {sticky: true})}).addTo(map);
}
function mhVeTT() {
  const e = document.getElementById("mhTB"); if (!e) return;
  e.textContent = MHU.tb ? mhMoTaTB(MHU.tb) : T("đang xem thiết bị…");
  const k = document.getElementById("mhKH"); if (k && MHU.kh) k.textContent = mhMoTaKH(MHU.kh);
  const c = document.getElementById("mhCanh"); if (c && MHU.kh) c.innerHTML = (MHU.kh.canh || []).map(x => `<div>⚠ ${esc(T(MH_CANH[x]))}</div>`).join("");
  const n = document.getElementById("mhSo"); if (n) n.textContent = MHU.ds.length ? T("{n} nhà từ mô hình", {n: MHU.ds.length}) : "";
  const nap = document.getElementById("mhNapB"); if (nap) { nap.disabled = MHU.san || MHU.nap || (MHU.kh && !MHU.kh.ok); nap.textContent = MHU.san ? "✓ " + T("Đã nạp") : MHU.nap ? T("Đang nạp…") : "⬇ " + T("Nạp mô hình"); }
  const d = document.getElementById("mhDungB"); if (d) d.hidden = !MHU.dangChay;
  ["mhKhungB", "mhDiemB", "mhTuB"].forEach(id => { const b = document.getElementById(id); if (b) b.disabled = MHU.dangChay || MHU.nap || (MHU.kh && !MHU.kh.ok); });
  const dm = document.getElementById("mhDiemB"); if (dm) dm.classList.toggle("on", MHU.diem);
}
function mhHTML() {
  const o = MHU.o, op = (v, ds) => ds.map(([k, t]) => `<option value="${k}"${String(v) === k ? " selected" : ""}>${esc(t)}</option>`).join("");
  return `<details id="mhW"${o.mo ? " open" : ""}><summary>🧠 ${esc(T("Mô hình EdgeTAM: tách từng nhà (chạy trong trình duyệt)"))}</summary>
    <div class="sm mu" id="mhTB"></div><div class="sm" id="mhKH"></div><div class="sm mh-canh" id="mhCanh"></div>
    <div class="row"><label>${esc(T("Chạy bằng"))} <select id="mhChon">${op(o.chon, [["tu", T("tự chọn theo máy")], ["gpu", T("GPU (WebGPU)")], ["cpu", T("CPU (WebAssembly)")]])}</select></label>
      <button type="button" id="mhNapB"></button><button type="button" id="mhXoaMayB" title="${esc(T("xoá mô hình đã lưu trong máy để giải phóng bộ nhớ"))}">🗑</button></div>
    <div class="row"><button type="button" id="mhKhungB" title="${esc(T("kéo một khung quanh một nhà trên bản đồ"))}">▭ ${esc(T("Khung"))}</button><button type="button" id="mhDiemB" title="${esc(T("bật rồi chạm vào mái nhà trên bản đồ; chạm lại nút để tắt"))}">• ${esc(T("Điểm"))}</button>
      <button type="button" id="mhTuB" title="${esc(T("đặt lưới điểm trên vùng mái (của luật màu nếu đã chạy, nếu chưa thì mặt nạ mái nhanh) và tách lần lượt từng nhà trong cả ảnh"))}">⚡ ${esc(T("Tự tách nhà"))}</button><button type="button" id="mhDungB" hidden>${esc(T("Dừng"))}</button></div>
    <div class="row sm"><label>${esc(T("bước lưới (m)"))} <input type="number" id="mhBuoc" min="3" max="20" step="1" value="${o.buocM}" style="width:52px"></label>
      <label>${esc(T("IoU dự đoán ≥"))} <input type="number" id="mhNguong" min="0.5" max="0.95" step="0.01" value="${o.nguong}" style="width:58px"></label>
</div>
    <div class="row"><span class="sm" id="mhSo"></span><button type="button" id="mhBoB" title="${esc(T("bỏ nhà vừa thêm"))}">↶</button><button type="button" id="mhXoaB" title="${esc(T("xoá mọi nhà từ mô hình"))}">×</button></div>
    <div class="sm mu" id="mhTT"></div><div id="mhTien" hidden><i></i></div>
    <div class="sm mu">${esc(T("EdgeTAM (Meta, Apache-2.0), bản ONNX của onnx-community; ONNX Runtime Web (MIT). Ảnh chỉ được xử lý trên máy này, không gửi đi đâu."))}</div></details>`;
}
const _a2bHTML328 = a2bHTML;
a2bHTML = function () { const s = _a2bHTML328(), k = s.indexOf('<div id="a2bKQ"'); return k < 0 ? s + mhHTML() : s.slice(0, k) + mhHTML() + s.slice(k); };
const _a2bGan328 = a2bGan;
a2bGan = function () { _a2bGan328();
  const $m = id => document.getElementById(id), dang = () => MHU.dangChay || MHU.nap;
  $m("mhW").ontoggle = () => { MHU.o.mo = $m("mhW").open; mhLuu(); if (MHU.o.mo) mhKeHoach(); };
  $m("mhChon").onchange = () => { MHU.o.chon = $m("mhChon").value; mhLuu(); if (MHU.san) { if (MHU.w) MHU.w.terminate(); MHU.w = null; MHU.san = false; MHU.emb = null; } mhKeHoach(); };
  $m("mhNapB").onclick = () => mhNap(); $m("mhXoaMayB").onclick = () => mhXoaMay();
  $m("mhKhungB").onclick = () => { if (dang() || !mhAnhOK()) return; if (!map.pm) return; MHU.ve = true; map.pm.enableDraw("Rectangle", {pathOptions: {color: "#ff9800"}}); msg(T("kéo một khung quanh nhà trên bản đồ"), "ok", 3000); };
  $m("mhDiemB").onclick = () => { if (dang()) return; if (!MHU.diem && !mhAnhOK()) return; MHU.diem = !MHU.diem; mhVeTT(); if (MHU.diem) msg(T("chạm vào mái nhà trên bản đồ"), "ok", 3000); };
  $m("mhTuB").onclick = () => { if (!dang()) mhTuTach(); };
  $m("mhDungB").onclick = () => { MHU.tok++; };
  $m("mhBuoc").onchange = () => { const v = +$m("mhBuoc").value; if (v >= 3 && v <= 20) { MHU.o.buocM = v; mhLuu(); } };
  $m("mhNguong").onchange = () => { const v = +$m("mhNguong").value; if (v >= 0.5 && v <= 0.95) { MHU.o.nguong = v; mhLuu(); } };
  if ($m("mhHien")) $m("mhHien").onchange = () => { MHU.o.hien = $m("mhHien").checked; mhLuu(); mhVeLop(); };
  $m("mhBoB").onclick = () => { if (!dang() && MHU.ds.length) { MHU.ds.pop(); mhSauDoi(); } };
  $m("mhXoaB").onclick = () => { if (!dang() && MHU.ds.length && confirm(T("Xoá {n} nhà từ mô hình?", {n: MHU.ds.length}))) { MHU.ds = []; mhSauDoi(); } };
  mhVeTT(); if (MHU.o.mo) mhKeHoach();
};
const _a2bMo328 = a2bMo;
a2bMo = function (on) { _a2bMo328(on); const P = document.getElementById("a2bP"); if (P && P.hidden) { MHU.diem = false; MHU.ve = false; if (MHU.lop) { map.removeLayer(MHU.lop); MHU.lop = null; } } else mhVeLop(); };
function mhPx(I, ll) { const p = CORE.to3857(ll.lng, ll.lat); return [Math.floor((p[0] - I.g.x0) / I.g.res), Math.floor((I.g.y1 - p[1]) / I.g.res)]; }
map.on("pm:create", e => {
  if (!MHU.ve) return; MHU.ve = false; try { map.pm.disableDraw(); } catch (x) { /* chưa bật */ }
  const b = e.layer.getBounds ? e.layer.getBounds() : null; map.removeLayer(e.layer); const I = A2BU.anh; if (!b || !I || !I.g) return;
  const a = mhPx(I, b.getNorthWest()), c = mhPx(I, b.getSouthEast()), hop = [Math.max(0, a[0]), Math.max(0, a[1]), Math.min(I.w, c[0] + 1), Math.min(I.h, c[1] + 1)];
  if (hop[2] - hop[0] < 3 || hop[3] - hop[1] < 3) { msg(T("khung nằm ngoài ảnh hoặc quá nhỏ"), "wa", 3000); return; }
  MHU.dangChay = true; mhVeTT(); mhNhaTu({hop}).catch(x => mhTT(T("lỗi mô hình: {e}", {e: String(x.message || x)}))).finally(() => { MHU.dangChay = false; mhVeTT(); });
});
map.getContainer().addEventListener("click", ev => {        // chế độ điểm: bắt nhấp trước Leaflet để các công cụ nhấp khác (tra cứu, lấy mẫu...) không chạy theo
  const P = document.getElementById("a2bP"); if (!MHU.diem || !P || P.hidden) return;
  if (ev.target && ev.target.closest && ev.target.closest(".pn27, .leaflet-control, dialog, #side, #fab")) return;
  ev.stopPropagation(); ev.preventDefault(); if (MHU.dangChay || MHU.nap) return; const I = A2BU.anh; if (!I || !I.g) return;
  const p = mhPx(I, map.mouseEventToLatLng(ev)); if (p[0] < 0 || p[1] < 0 || p[0] >= I.w || p[1] >= I.h) { mhTT(T("điểm nằm ngoài ảnh")); return; }
  MHU.dangChay = true; mhVeTT(); mhNhaTu({diem: [p]}).catch(x => mhTT(T("lỗi mô hình: {e}", {e: String(x.message || x)}))).finally(() => { MHU.dangChay = false; mhVeTT(); });
}, true);
(function mhTao() { const st = document.createElement("style");
  st.textContent = `#mhW{margin-top:6px}#mhW .row{margin:4px 0}#mhW .mh-canh div{color:#b54708}#mhTien{height:3px;background:#dfe5ec;border-radius:2px;overflow:hidden;margin:3px 0}#mhTien i{display:block;height:100%;width:0;background:#7a5af8;transition:width .2s}
    #mhW button.on{background:#7a5af8;color:#fff}`;
  document.head.appendChild(st); })();
