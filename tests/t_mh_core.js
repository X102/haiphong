// Bản 3.28: lõi mô hình EdgeTAM (mh_core.js): chọn cấu hình theo thiết bị, chuẩn bị ảnh, đổi toạ độ, phóng mặt nạ, thành phần,
// đa giác nhà, lớp mái theo màu, lưới điểm, chia ô chồng lấn. Chạy bằng node, không cần mô hình thật.
const {ok, xong} = require("./kiemtra");
global.A2B = require("../anh2bd_core.js").A2B;
const {MH} = require("../mh_core.js");
const MB = b => +(b / 1e6).toFixed(1);
// 1. cấu hình theo thiết bị
let k = MH.keHoach({gpu: {f16: true, fallback: false, maxBuf: 2 ** 31}, simd: true, mem: 32, cores: 20}, "tu");
ok(k.ok && k.ep === "webgpu" && k.enc === "vision_encoder" && k.dec === "prompt_encoder_mask_decoder_fp16" && k.rt.js === "ort.webgpu.min.js" && k.luong === 1 && !k.canh.length,
   `máy có WebGPU và shader-f16: mã hoá fp32 + giải mã fp16 trên GPU, tải ${MB(k.byte)} MB (mô hình ${MB(k.byteMH)} MB)`);
k = MH.keHoach({gpu: {f16: false, fallback: false, maxBuf: 2 ** 30}, simd: true}, "tu");
ok(k.ep === "webgpu" && k.dec === "prompt_encoder_mask_decoder", "WebGPU không có f16: giải mã fp32");
k = MH.keHoach({gpu: {f16: true, fallback: true}, simd: true}, "tu");
ok(k.ep === "wasm" && k.enc === "vision_encoder_fp16" && k.dec === "prompt_encoder_mask_decoder_int8" && k.rt.js === "ort.wasm.min.js", `bộ điều hợp WebGPU dự phòng (phần mềm): chạy CPU, mã hoá fp16 + giải mã int8, tải ${MB(k.byte)} MB`);
k = MH.keHoach({gpu: {f16: true, fallback: false, maxBuf: 128 * 2 ** 20}, simd: true}, "tu");
ok(k.ep === "wasm", "WebGPU giới hạn bộ đệm dưới 256 MB: chạy CPU");
k = MH.keHoach({gpu: {f16: true}, simd: true}, "cpu"); ok(k.ep === "wasm", "người dùng chọn CPU");
k = MH.keHoach({gpu: null, simd: true, mobile: true, mem: 2, saveData: true}, "gpu");
ok(k.ep === "wasm" && ["khong_gpu", "bo_nho", "tiet_kiem", "dt_cpu"].every(c => k.canh.includes(c)) && k.giay[0] >= 5, "điện thoại không WebGPU, bộ nhớ 2 GB, tiết kiệm dữ liệu: CPU kèm 4 cảnh báo");
ok(MH.keHoach({simd: false}).ok === false && MH.keHoach({simd: false}).lyDo === "simd", "trình duyệt không có WebAssembly SIMD: không chạy được");
ok(MH.keHoach({gpu: null, simd: true, coi: true, cores: 8}).luong === 4 && MH.keHoach({gpu: null, simd: true, coi: false, cores: 8}).luong === 1, "đa luồng chỉ khi trang được cô lập nguồn gốc (tối đa 4 luồng)");
const u = MH.urlMH("vision_encoder_fp16");
ok(u.model.endsWith("/resolve/" + MH.REV + "/onnx/vision_encoder_fp16.onnx") && u.ext.endsWith("vision_encoder_fp16.onnx_data") && u.extTen === "vision_encoder_fp16.onnx_data", "địa chỉ mô hình ghim đúng bản đã kiểm");
// 2. chuẩn bị ảnh
const W = 1024, H = 1024, rgba = new Uint8ClampedArray(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = (y * W + x) * 4; rgba[p] = 255; rgba[p + 1] = x & 255; rgba[p + 2] = 0; rgba[p + 3] = 255; }
let f = MH.chuanBi(rgba, W, H, 0, 0, 1024, 1024), NN = 1024 * 1024;
ok(Math.abs(f[0] - (1 - 0.485) / 0.229) < 1e-5 && Math.abs(f[NN + 100] - (100 / 255 - 0.456) / 0.224) < 1e-5 && Math.abs(f[2 * NN + 5] - (0 - 0.406) / 0.225) < 1e-5, "ô 1024 × 1024: giữ nguyên điểm ảnh, chuẩn hoá ImageNet theo kênh (CHW)");
f = MH.chuanBi(rgba, W, H, 100, 50, 512, 512);
const g = u2 => (f[NN + 10 * 1024 + u2] * 0.224 + 0.456) * 255;
ok(Math.abs(g(200) - (100 + (200 + 0.5) / 2 - 0.5)) < 0.01 && Math.abs(g(201) - (100 + (201 + 0.5) / 2 - 0.5)) < 0.01, "ô 512 × 512 phóng lên 1024: nội suy song tuyến đúng tâm điểm ảnh");
const t = MH.toaDo(612, 306, {x0: 100, y0: 50, w: 512, h: 512}); ok(t[0] === 1024 && t[1] === 512, "đổi toạ độ điểm ảnh sang khung 1024 của ô");
// 3. phóng mặt nạ
const pred = new Float32Array(3 * 256 * 256).fill(-5);
for (let j = 32; j < 96; j++) for (let i = 64; i < 128; i++) pred[256 * 256 + j * 256 + i] = 5;   // mặt nạ thứ 2
for (let j = 150; j < 160; j++) for (let i = 10; i < 20; i++) pred[256 * 256 + j * 256 + i] = 5;  // mảnh rời
let R = MH.matNa(pred, 1, 1024, 1024);
ok(R.x0 === 40 && R.x1 === 511 && R.y0 === 128 && R.y1 === 639 && Math.abs(R.n - (256 * 256 + 40 * 40)) <= 16, `phóng 256 → 1024: khối 64 × 64 thành 256 × 256 điểm ảnh (góc bo do nội suy), đủ cả mảnh rời (${R.n} điểm ảnh)`);
ok(MH.matNa(pred, 0, 1024, 1024).n === 0 && MH.chonMat([0.2, 0.9, 0.5]) === 1, "mặt nạ rỗng; chọn mặt nạ có điểm IoU dự đoán cao nhất");
{ const p2 = new Float32Array(3 * 256 * 256).fill(-5); for (let j = 32; j < 96; j++) for (let i = 64; i < 128; i++) p2[256 * 256 + j * 256 + i] = 5;
  const R2 = MH.matNa(p2, 1, 600, 400); ok(Math.abs(R2.x0 - 150) <= 1 && Math.abs(R2.x1 - 299) <= 1 && Math.abs(R2.y0 - 50) <= 1 && Math.abs(R2.y1 - 149) <= 1, "ô không vuông 600 × 400: mặt nạ giãn đúng theo từng chiều"); }
R = MH.matNa(pred, 1, 1024, 1024);
let T = MH.thanhPhan(R, 1024, 1024, 300, 200);
ok(T && Math.abs(T.n - 256 * 256) <= 8 && T.x0 === 256 && T.w === 256 && T.y0 === 128 && T.h === 256, "thành phần chứa điểm gợi ý: bỏ mảnh rời, cắt theo khung bao của nó");
T = MH.thanhPhan(R, 1024, 1024, 50, 610); ok(Math.abs(T.n - 40 * 40) <= 8 && T.x0 === 40 && T.w === 40, "điểm gợi ý rơi vào mảnh nhỏ: lấy đúng mảnh đó");
// 4. đa giác nhà
const mk = (w, h, f2) => { const m = new Uint8Array(w * h); let n = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f2(x, y)) { m[y * w + x] = 1; n++; } return {m, w, h, x0: 1000, y0: 2000, n}; };
const g30 = 30 * Math.PI / 180, quay = mk(200, 200, (x, y) => { const dx = x - 100, dy = y - 100, a = dx * Math.cos(g30) + dy * Math.sin(g30), b = -dx * Math.sin(g30) + dy * Math.cos(g30); return Math.abs(a) < 60 && Math.abs(b) < 30; });
let D = MH.daGiacNha(quay, {});
ok(D && D.kieu === "hcn" && D.pts.length === 4 && D.pts.every(p => p[0] > 1000 && p[1] > 2000) && Math.abs(D.dt - 7200) < 250, `nhà xoay 30°: hình chữ nhật 4 đỉnh, đúng vị trí trong ảnh lớn (${D.dt} điểm ảnh)`);
D = MH.daGiacNha(mk(200, 200, (x, y) => (x > 20 && x < 180 && y > 20 && y < 70) || (x > 20 && x < 70 && y > 20 && y < 180)), {});
ok(D.kieu === "dp" && D.pts.length >= 6 && D.pts.length <= 10, `nhà chữ L: Douglas–Peucker ${D.pts.length} đỉnh`);
// 5. lớp mái theo màu
const anh = new Uint8ClampedArray(300 * 100 * 4); for (let y = 0; y < 100; y++) for (let x = 0; x < 300; x++) { const p = (y * 300 + x) * 4, c = x < 100 ? [182, 106, 85] : x < 200 ? [70, 110, 190] : [150, 150, 150]; anh[p] = c[0]; anh[p + 1] = c[1]; anh[p + 2] = c[2]; anh[p + 3] = 255; }
const o1 = {m: new Uint8Array(50 * 50).fill(1), w: 50, h: 50, x0: 0, y0: 0};
ok(MH.lopMau(anh, 300, o1, 20, 20, 1, 1) === 1 && MH.lopMau(anh, 300, o1, 120, 20, 1, 1) === 2 && MH.lopMau(anh, 300, o1, 220, 20, 1, 1) === 3, "lớp mái theo màu trung bình: đỏ, xanh lam, xám");
// 6. lưới điểm, chia ô
const roof = new Uint8Array(100 * 100); for (let y = 20; y < 60; y++) for (let x = 0; x < 100; x++) roof[y * 100 + x] = 1;
const pts = MH.luoiDiem(roof, 100, 100, 16); ok(pts.length === 6 * 3 && pts.every(([x, y]) => roof[y * 100 + x]), "lưới điểm bước 16 chỉ lấy điểm rơi vào mái");
const os = MH.chiaO(2500, 1100, 1024, 128);
ok(os.length === 6 && os.every(o => o.w === 1024 && o.h === 1024 && o.x0 + o.w <= 2500 && o.y0 + o.h <= 1100) && os.some(o => o.x0 + o.w === 2500) && os.some(o => o.y0 + o.h === 1100), `ảnh 2500 × 1100: ${os.length} ô 1024 chồng lấn, phủ hết biên`);
let le = Infinity; for (let y = 0; y < 1100; y += 7) for (let x = 0; x < 2500; x += 7) { const o = os[MH.oChua(os, x, y)];
  const d = Math.min(o.x0 === 0 ? Infinity : x - o.x0, o.x0 + o.w === 2500 ? Infinity : o.x0 + o.w - 1 - x, o.y0 === 0 ? Infinity : y - o.y0, o.y0 + o.h === 1100 ? Infinity : o.y0 + o.h - 1 - y); if (d < le) le = d; }
ok(le >= 64, `mỗi điểm thuộc ô có tâm gần nhất, cách mép trong của ô ít nhất ${le} điểm ảnh (≥ 64)`);
ok(MH.chiaO(800, 600).length === 1 && MH.chiaO(800, 600)[0].w === 800, "ảnh nhỏ hơn 1024: một ô bằng cả ảnh");
ok(MH.coNaN(Float32Array.from([1, NaN, 2]), 1) && !MH.coNaN(Float32Array.from([1, 2, 3]), 1), "phát hiện NaN trong đặc trưng (tràn số fp16)");
xong();
