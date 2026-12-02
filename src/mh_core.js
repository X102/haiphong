/* Bản 3.28: lõi mô hình phân đoạn EdgeTAM (SAM 2 thu nhỏ cho thiết bị, Apache-2.0) chạy trong trình duyệt bằng ONNX Runtime Web.
   Phần thuần (không đụng DOM, chạy được trong node để kiểm thử): chọn cấu hình theo thiết bị, chuẩn bị ảnh đầu vào 1024 × 1024,
   đổi toạ độ, phóng mặt nạ 256 × 256 về cỡ ô ảnh, lấy thành phần chứa điểm gợi ý, đa giác hoá (dùng lại A2B), lớp mái theo màu,
   lưới điểm gợi ý cho chế độ tự tách nhà.
   Số đo trên máy thử (Intel Iris Xe, Chrome 156, 02/12/2026, ảnh 1024 × 1024): mã hoá 0,27–0,29 s WebGPU fp32, 1,5–1,7 s WASM fp16
   một luồng; giải mã 60–120 ms WebGPU, 125–190 ms WASM. Bản mã hoá fp16 trên WebGPU cho toàn NaN (tràn số f16) nên không dùng;
   bản mã hoá int8 trên WASM chậm 20 lần (30 s) nên không dùng. */
var MH = (function () {
  "use strict";
  var REV = "9c77c7bff7fd0f3079585fa17af7f730ddc531ed";                       // bản đã kiểm của onnx-community/EdgeTAM-ONNX
  var HF = "https://huggingface.co/onnx-community/EdgeTAM-ONNX/resolve/" + REV + "/onnx/";
  var ORT = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
  var CO = {                                                                // byte: [tệp .onnx, tệp .onnx_data]
    vision_encoder: [192225, 19532576], vision_encoder_fp16: [167617, 9739536],
    prompt_encoder_mask_decoder: [213114, 20958208], prompt_encoder_mask_decoder_fp16: [229799, 10454016], prompt_encoder_mask_decoder_int8: [289884, 8662016]
  };
  var RT = {                                                                // thư viện ONNX Runtime Web theo đường chạy
    gpu: {js: "ort.webgpu.min.js", mjs: "ort-wasm-simd-threaded.asyncify.mjs", wasm: "ort-wasm-simd-threaded.asyncify.wasm", byte: 28748000 + 120000},
    cpu: {js: "ort.wasm.min.js", mjs: "ort-wasm-simd-threaded.mjs", wasm: "ort-wasm-simd-threaded.wasm", byte: 14850000 + 70000}
  };
  var N = 1024, M = 256, MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];

  /* tb: {gpu: null | {f16, fallback, maxBuf, vendor, arch}, simd, mem (GB, có thể thiếu), cores, saveData, mobile, coi}; chon: "tu" | "gpu" | "cpu" */
  function keHoach(tb, chon) {
    tb = tb || {}; chon = chon || "tu";
    if (tb.simd === false) return {ok: false, lyDo: "simd"};
    var g = tb.gpu, gpuDuoc = !!(g && !g.fallback && (g.maxBuf == null || g.maxBuf >= 268435456)), dung = chon !== "cpu" && gpuDuoc, canh = [];
    if (chon === "gpu" && !gpuDuoc) canh.push("khong_gpu");
    var enc = dung ? "vision_encoder" : "vision_encoder_fp16", dec = dung ? (g.f16 ? "prompt_encoder_mask_decoder_fp16" : "prompt_encoder_mask_decoder") : "prompt_encoder_mask_decoder_int8";
    var rt = dung ? RT.gpu : RT.cpu, byteMH = CO[enc][0] + CO[enc][1] + CO[dec][0] + CO[dec][1];
    if (tb.mem != null && tb.mem <= 2) canh.push("bo_nho");
    if (tb.saveData) canh.push("tiet_kiem");
    if (tb.mobile && !dung) canh.push("dt_cpu");
    var luong = tb.coi ? Math.max(1, Math.min(4, (tb.cores || 2) - 1)) : 1;
    return {ok: true, ep: dung ? "webgpu" : "wasm", enc: enc, dec: dec, rt: rt, luong: luong, byte: byteMH + rt.byte, byteMH: byteMH,
      giay: dung ? [0.3, 1.5] : (tb.mobile ? [5, 15] : [1.5, 4]), canh: canh};
  }
  function urlMH(ten, goc) { var b = goc || HF; return {model: b + ten + ".onnx", ext: b + ten + ".onnx_data", extTen: ten + ".onnx_data"}; }

  /* ô ảnh (x0, y0, w, h) của ảnh RGBA rộng W -> Float32 CHW 3 × 1024 × 1024 (nội suy song tuyến, chuẩn hoá ImageNet) */
  function chuanBi(rgba, W, H, x0, y0, w, h) {
    var o = new Float32Array(3 * N * N), sx = w / N, sy = h / N, u, v, k;
    for (v = 0; v < N; v++) {
      var fy = y0 + (v + 0.5) * sy - 0.5, yA = Math.floor(fy), ay = fy - yA, ya = Math.min(H - 1, Math.max(0, yA)), yb = Math.min(H - 1, Math.max(0, yA + 1));
      for (u = 0; u < N; u++) {
        var fx = x0 + (u + 0.5) * sx - 0.5, xA = Math.floor(fx), ax = fx - xA, xa = Math.min(W - 1, Math.max(0, xA)), xb = Math.min(W - 1, Math.max(0, xA + 1));
        var p00 = (ya * W + xa) * 4, p01 = (ya * W + xb) * 4, p10 = (yb * W + xa) * 4, p11 = (yb * W + xb) * 4, q = v * N + u;
        for (k = 0; k < 3; k++) {
          var val = (1 - ay) * ((1 - ax) * rgba[p00 + k] + ax * rgba[p01 + k]) + ay * ((1 - ax) * rgba[p10 + k] + ax * rgba[p11 + k]);
          o[k * N * N + q] = (val / 255 - MEAN[k]) / STD[k];
        }
      }
    }
    return o;
  }
  /* toạ độ điểm ảnh của ảnh lớn -> toạ độ trong khung 1024 của ô (x0, y0, w, h) */
  function toaDo(px, py, o) { return [(px - o.x0) * N / o.w, (py - o.y0) * N / o.h]; }
  function chonMat(iou) { var b = 0; for (var i = 1; i < iou.length; i++) if (iou[i] > iou[b]) b = i; return b; }

  /* mặt nạ thứ k (logit 256 × 256, trải đều trên cả ô) -> mặt nạ w × h; chỉ tính trong khung bao vùng dương (nới 1 ô) */
  function matNa(pred, k, w, h, nguong) {
    nguong = nguong || 0; var off = k * M * M, a0 = M, a1 = -1, b0 = M, b1 = -1, i, j;
    for (j = 0; j < M; j++) for (i = 0; i < M; i++) if (pred[off + j * M + i] > nguong) { if (i < a0) a0 = i; if (i > a1) a1 = i; if (j < b0) b0 = j; if (j > b1) b1 = j; }
    var m = new Uint8Array(w * h), n = 0;
    if (a1 < 0) return {m: m, n: 0, x0: 0, y0: 0, x1: -1, y1: -1};
    var X0 = Math.max(0, Math.floor((a0 - 1) * w / M)), X1 = Math.min(w - 1, Math.ceil((a1 + 2) * w / M)), Y0 = Math.max(0, Math.floor((b0 - 1) * h / M)), Y1 = Math.min(h - 1, Math.ceil((b1 + 2) * h / M));
    var mx0 = w, mx1 = -1, my0 = h, my1 = -1;
    for (var y = Y0; y <= Y1; y++) {
      var fy = (y + 0.5) * M / h - 0.5, yA = Math.floor(fy), ay = fy - yA, ya = Math.min(M - 1, Math.max(0, yA)), yb = Math.min(M - 1, Math.max(0, yA + 1));
      for (var x = X0; x <= X1; x++) {
        var fx = (x + 0.5) * M / w - 0.5, xA = Math.floor(fx), ax = fx - xA, xa = Math.min(M - 1, Math.max(0, xA)), xb = Math.min(M - 1, Math.max(0, xA + 1));
        var val = (1 - ay) * ((1 - ax) * pred[off + ya * M + xa] + ax * pred[off + ya * M + xb]) + ay * ((1 - ax) * pred[off + yb * M + xa] + ax * pred[off + yb * M + xb]);
        if (val > nguong) { m[y * w + x] = 1; n++; if (x < mx0) mx0 = x; if (x > mx1) mx1 = x; if (y < my0) my0 = y; if (y > my1) my1 = y; }
      }
    }
    return {m: m, n: n, x0: mx0, y0: my0, x1: mx1, y1: my1};
  }
  /* giữ thành phần liên thông (8 hướng) chứa điểm (sx, sy) hoặc lớn nhất -> mặt nạ con trong khung bao + vị trí */
  function thanhPhan(R, w, h, sx, sy) {
    if (!R.n) return null;
    var bw = R.x1 - R.x0 + 1, bh = R.y1 - R.y0 + 1, sub = new Uint8Array(bw * bh), x, y;
    for (y = 0; y < bh; y++) for (x = 0; x < bw; x++) sub[y * bw + x] = R.m[(y + R.y0) * w + x + R.x0];
    var C = A2B.nhan(sub, bw, bh, true), chon = 0;
    if (sx != null) { var lx = Math.round(sx) - R.x0, ly = Math.round(sy) - R.y0; if (lx >= 0 && ly >= 0 && lx < bw && ly < bh) chon = C.L[ly * bw + lx]; }
    if (!chon) { var best = 0; for (var k = 1; k <= C.n; k++) if (C.dt[k] > best) { best = C.dt[k]; chon = k; } }
    var cx0 = bw, cx1 = -1, cy0 = bh, cy1 = -1, n = 0, i;               // cắt theo khung bao của riêng thành phần
    for (i = 0; i < sub.length; i++) if (C.L[i] === chon) { x = i % bw; y = (i - x) / bw; n++; if (x < cx0) cx0 = x; if (x > cx1) cx1 = x; if (y < cy0) cy0 = y; if (y > cy1) cy1 = y; }
    var ow = cx1 - cx0 + 1, oh = cy1 - cy0 + 1, out = new Uint8Array(ow * oh);
    for (y = 0; y < oh; y++) for (x = 0; x < ow; x++) if (C.L[(y + cy0) * bw + x + cx0] === chon) out[y * ow + x] = 1;
    return {m: out, w: ow, h: oh, x0: R.x0 + cx0, y0: R.y0 + cy0, n: n};
  }
  /* đa giác một nhà (toạ độ điểm ảnh của ô): độ chữ nhật > ngưỡng thì hình chữ nhật bao nhỏ nhất, còn lại Douglas–Peucker */
  function daGiacNha(T, ts) {
    var o = A2B.tron(ts).dg, C = A2B.nhan(T.m, T.w, T.h, true), dau = -1, k = 0, best = 0;
    for (var j = 1; j <= C.n; j++) if (C.dt[j] > best) { best = C.dt[j]; k = j; }
    for (var i = 0; i < T.m.length; i++) if (C.L[i] === k) { dau = i; break; }
    if (dau < 0) return null;
    var p = A2B.doBien(C.L, k, T.w, T.h, dau), A = A2B.dtVong(p); if (p.length < 3) return null;
    var R = A2B.hcnNhoNhat(p), r = R.dt ? A / R.dt : 0, P = A2B.chuVi(p), q, kieu;
    if (r > o.chuNhat) { q = R.pts; kieu = "hcn"; } else { q = A2B.dpKin(p, Math.min(Math.max(o.eps * P, o.eMin), o.eMax)); kieu = "dp"; }
    return {pts: q.map(function (z) { return [z[0] + T.x0, z[1] + T.y0]; }), kieu: kieu, dt: T.n, chuNhat: r, goc: p.length};
  }
  /* lớp mái theo màu trung bình bên trong mặt nạ (luật HSV của A2B): 1 mái đỏ, 2 mái xanh, 3 mái bằng/sáng/xám */
  function lopMau(rgba, W, T, ox, oy, sx, sy) {
    var s = [0, 0, 0], n = 0;
    for (var y = 0; y < T.h; y++) for (var x = 0; x < T.w; x++) if (T.m[y * T.w + x]) {
      var X = Math.round(ox + (T.x0 + x + 0.5) * sx - 0.5), Y = Math.round(oy + (T.y0 + y + 0.5) * sy - 0.5), p = (Y * W + X) * 4;
      s[0] += rgba[p]; s[1] += rgba[p + 1]; s[2] += rgba[p + 2]; n++;
    }
    if (!n) return 3;
    var q = A2B.hsv(Uint8Array.from(s.map(function (v) { return Math.round(v / n); })), 1), l = A2B.phanLoai(q.H, q.S, q.V, 1)[0];
    return l === 1 || l === 2 ? l : 3;
  }
  /* lưới điểm gợi ý (bước b điểm ảnh) rơi vào mặt nạ mái/khối nhà */
  function luoiDiem(mask, w, h, b) {
    var out = [], h2 = Math.floor(b / 2);
    for (var y = h2; y < h; y += b) for (var x = h2; x < w; x += b) if (mask[y * w + x]) out.push([x, y]);
    return out;
  }
  /* chia ảnh lớn thành các ô ≤ 1024 chồng lấn; mỗi điểm thuộc ô có phần giữa chứa nó */
  function chiaO(w, h, cap, chong) {
    cap = cap || N; chong = chong || 128;
    var ds = [], bx = w <= cap ? [0] : [], by = h <= cap ? [0] : [], s = cap - chong, v;
    if (!bx.length) { for (v = 0; v + cap < w; v += s) bx.push(v); bx.push(w - cap); }
    if (!by.length) { for (v = 0; v + cap < h; v += s) by.push(v); by.push(h - cap); }
    by.forEach(function (y0) { bx.forEach(function (x0) { ds.push({x0: x0, y0: y0, w: Math.min(cap, w), h: Math.min(cap, h)}); }); });
    return ds;
  }
  function oChua(ds, x, y) {                              // ô có tâm gần điểm nhất (theo khoảng cách Chebyshev chuẩn hoá): mỗi điểm thuộc đúng một ô, xa mép ô nhất có thể
    var tot = 0, dm = Infinity;
    for (var i = 0; i < ds.length; i++) { var o = ds[i]; if (x < o.x0 || y < o.y0 || x >= o.x0 + o.w || y >= o.y0 + o.h) continue;
      var dx = Math.abs(x + 0.5 - o.x0 - o.w / 2) / o.w, dy = Math.abs(y + 0.5 - o.y0 - o.h / 2) / o.h, d = Math.max(dx, dy) + 1e-3 * (dx + dy); if (d < dm) { dm = d; tot = i; } }
    return tot;
  }
  function coNaN(a, buoc) { buoc = buoc || 997; for (var i = 0; i < a.length; i += buoc) if (!(a[i] === a[i]) || a[i] === Infinity || a[i] === -Infinity) return true; return false; }
  return {REV: REV, HF: HF, ORT: ORT, CO: CO, RT: RT, N: N, keHoach: keHoach, urlMH: urlMH, chuanBi: chuanBi, toaDo: toaDo, chonMat: chonMat, matNa: matNa, thanhPhan: thanhPhan,
    daGiacNha: daGiacNha, lopMau: lopMau, luoiDiem: luoiDiem, chiaO: chiaO, oChua: oChua, coNaN: coNaN};
})();
if (typeof module !== "undefined") module.exports = {MH: MH};
