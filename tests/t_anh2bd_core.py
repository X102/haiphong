# Bản 3.27: kiểm lõi «ảnh vệ tinh thành bản đồ» (anh2bd_core.js) đối chiếu OpenCV: HSV, làm mờ Gauss 7 × 7, CIELAB, đóng/mở hình thái học,
# thành phần liên thông 8 hướng + lọc diện tích, diện tích đường bao, hình chữ nhật bao nhỏ nhất, Douglas–Peucker; rồi chạy cả quy trình trên
# một cảnh tổng hợp có đáp án (đường, mái đỏ, mái xanh lam, mái sáng có lõi lẫn màu đường, cây, cây trong bóng, bóng nhà trên mặt đường):
# độ chính xác từng lớp, số khối nhà, đa giác chữ nhật, lấp lỗ, số hoá tay, SLIC (số siêu điểm ảnh, liên thông), K-means, lấy mẫu màu.
import json, subprocess, os, tempfile
import numpy as np, cv2
D = os.path.dirname(os.path.abspath(__file__)); CORE = os.path.join(D, "..", "anh2bd_core.js")
if not os.path.exists(CORE): CORE = os.path.join(D, "..", "src", "anh2bd_core.js")
TMP = tempfile.mkdtemp(); loi = 0
def ok(c, m):
    global loi
    print(("  ok  " if c else "  LỖI ") + m)
    if not c: loi += 1
def js(code, **arr):
    """chạy code JS với các mảng numpy (ghi ra tệp nhị phân), trả JSON; mảng kết quả trả về dạng {"__u8": tên} được đọc lại"""
    for k, a in arr.items(): np.ascontiguousarray(a).tofile(os.path.join(TMP, k + ".bin"))
    pre = "const fs = require('fs'), {A2B} = require(%s), T = %s; const rd = (k, C) => { const b = fs.readFileSync(T + '/' + k + '.bin'); return new C(b.buffer, b.byteOffset, b.byteLength / C.BYTES_PER_ELEMENT); };" % (json.dumps(CORE), json.dumps(TMP))
    post = "const R = (() => { %s })(); const ra = {}; const out = JSON.stringify(R, (k, v) => { if (v && v.buffer instanceof ArrayBuffer && v.BYTES_PER_ELEMENT) { const n = 'o' + Object.keys(ra).length; ra[n] = v; fs.writeFileSync(T + '/' + n + '.bin', Buffer.from(v.buffer, v.byteOffset, v.byteLength)); return {__bin: n, t: v.constructor.name}; } return typeof v === 'number' && !isFinite(v) ? null : v; }); console.log(out);" % code
    r = subprocess.run(["node", "--max-old-space-size=4096", "-e", pre + post], capture_output=True, text=True)
    if r.returncode: print(r.stderr[-3000:]); raise SystemExit(1)
    def doc(o):
        if isinstance(o, dict) and "__bin" in o: return np.fromfile(os.path.join(TMP, o["__bin"] + ".bin"), dtype={"Uint8Array": np.uint8, "Int32Array": np.int32, "Float32Array": np.float32, "Float64Array": np.float64, "Uint8ClampedArray": np.uint8}[o["t"]])
        if isinstance(o, dict): return {k: doc(v) for k, v in o.items()}
        if isinstance(o, list): return [doc(v) for v in o]
        return o
    return doc(json.loads(r.stdout))

rng = np.random.default_rng(327)
# ---------- 1. HSV, làm mờ, CIELAB
rgb = rng.integers(0, 256, (120, 140, 3), dtype=np.uint8)
r = js("const N = 120 * 140, a = rd('rgb', Uint8Array), q = A2B.hsv(a, N); return {H: q.H, S: q.S, V: q.V, M: A2B.moRGB(a, 140, 120, 7), L: A2B.lab(a, N)};", rgb=rgb)
cv = cv2.cvtColor(rgb[..., ::-1], cv2.COLOR_BGR2HSV).reshape(-1, 3).astype(int)
dH = np.minimum(np.abs(r["H"].astype(int) - cv[:, 0]), 180 - np.abs(r["H"].astype(int) - cv[:, 0]))
ok(r["V"].tolist() == cv[:, 2].tolist() and np.abs(r["S"].astype(int) - cv[:, 1]).max() <= 1 and dH.max() <= 1 and (dH == 0).mean() > 0.97,
   f"HSV khớp OpenCV: V đúng hết, S lệch ≤ 1, H lệch ≤ 1 ({100 * (dH == 0).mean():.1f} % trùng hẳn)")
gb = cv2.GaussianBlur(rgb, (7, 7), 0).reshape(-1).astype(int)
ok(np.abs(r["M"].astype(int) - gb).max() <= 1, f"làm mờ Gauss 7 × 7 (σ = 1,4) khớp OpenCV, lệch tối đa {np.abs(r['M'].astype(int) - gb).max()}")
lab = cv2.cvtColor(rgb.astype(np.float32) / 255, cv2.COLOR_RGB2Lab).reshape(-1)
ok(np.abs(r["L"] - lab).max() < 0.6, f"CIELAB khớp OpenCV (ảnh thực), lệch tối đa {np.abs(r['L'] - lab).max():.3f}")

# ---------- 2. hình thái học, thành phần liên thông
m = (cv2.GaussianBlur(rng.random((150, 170)).astype(np.float32), (9, 9), 0) > 0.5).astype(np.uint8)
r = js("const m = rd('m', Uint8Array), w = 170, h = 150; return {d5: A2B.dong(m, w, h, 5), o7: A2B.moHT(m, w, h, 7), d9: A2B.dong(m, w, h, 9), l: A2B.locDT(m, w, h, 60), n: A2B.nhan(m, w, h, true).n};", m=m)
K = lambda k: np.ones((k, k), np.uint8)
ok(np.array_equal(r["d5"].reshape(m.shape), cv2.morphologyEx(m, cv2.MORPH_CLOSE, K(5))) and np.array_equal(r["o7"].reshape(m.shape), cv2.morphologyEx(m, cv2.MORPH_OPEN, K(7))) and np.array_equal(r["d9"].reshape(m.shape), cv2.morphologyEx(m, cv2.MORPH_CLOSE, K(9))),
   "phép đóng 5 × 5, 9 × 9 và phép mở 7 × 7 trùng OpenCV từng điểm ảnh")
n, lb, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8); keep = np.zeros(n, bool); keep[1:] = st[1:, cv2.CC_STAT_AREA] >= 60
ok(r["n"] == n - 1 and np.array_equal(r["l"].reshape(m.shape), keep[lb].astype(np.uint8)), f"thành phần liên thông 8 hướng ({r['n']}) và lọc diện tích < 60 px trùng OpenCV")

# ---------- 3. đường bao, hình chữ nhật bao nhỏ nhất, Douglas–Peucker
canvas = np.zeros((300, 400), np.uint8)
cv2.rectangle(canvas, (20, 20), (120, 80), 1, -1)                                   # chữ nhật thẳng
box = cv2.boxPoints(((250, 70), (110, 50), 27)).astype(np.int32); cv2.fillPoly(canvas, [box], 1)   # chữ nhật xoay 27°
cv2.fillPoly(canvas, [np.array([[30, 150], [150, 150], [150, 180], [70, 180], [70, 260], [30, 260]], np.int32)], 1)   # chữ L
cv2.circle(canvas, (300, 210), 55, 1, -1)
r = js("const m = rd('m', Uint8Array), w = 400, h = 300, C = A2B.nhan(m, w, h, true), out = []; const dau = {}; for (let i = 0; i < w * h; i++) { const l = C.L[i]; if (l && dau[l] == null) dau[l] = i; }"
       "for (let k = 1; k <= C.n; k++) { const p = A2B.doBien(C.L, k, w, h, dau[k]), R = A2B.hcnNhoNhat(p); out.push({n: p.length, a: A2B.dtVong(p), P: A2B.chuVi(p), ra: R.dt, x: p[0][0], y: p[0][1], dp: A2B.dpKin(p, 3).length}); } return {out, dg: A2B.daGiacHoa(m, w, h, 500)};", m=canvas)
cs, _ = cv2.findContours(canvas, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
cvA = sorted(cv2.contourArea(c) for c in cs); jsA = sorted(o["a"] for o in r["out"])
cvR = sorted(cv2.minAreaRect(c)[1][0] * cv2.minAreaRect(c)[1][1] for c in cs); jsR = sorted(o["ra"] for o in r["out"])
cvP = sorted(cv2.arcLength(c, True) for c in cs); jsP = sorted(o["P"] for o in r["out"])
cvDP = sorted(len(cv2.approxPolyDP(c, 3, True)) for c in cs); jsDP = sorted(o["dp"] for o in r["out"])
ok(len(cs) == len(r["out"]) and all(abs(a - b) <= 0.5 for a, b in zip(cvA, jsA)) and all(abs(a - b) / b < 0.01 for a, b in zip(cvP, jsP)),
   f"dò biên ngoài: {len(cs)} đường bao, diện tích và chu vi trùng cv2.findContours/contourArea/arcLength: {[round(a) for a in jsA]}")
ok(all(abs(a - b) / b < 0.01 for a, b in zip(cvR, jsR)), f"hình chữ nhật bao nhỏ nhất trùng cv2.minAreaRect (lệch < 1 %): {[round(a) for a in jsR]}")
ok(all(abs(a - b) <= 2 for a, b in zip(cvDP, jsDP)), f"Douglas–Peucker ε = 3 px: số đỉnh {jsDP} so với cv2.approxPolyDP {cvDP}")
kieu = sorted((round(o["dt"]), o["kieu"], len(o["pts"])) for o in r["dg"])
ok(sum(1 for o in r["dg"] if o["kieu"] == "hcn" and len(o["pts"]) == 4) == 2 and sum(1 for o in r["dg"] if o["kieu"] == "dp") == 2,
   f"đa giác hoá: hai chữ nhật thành 4 đỉnh (độ chữ nhật > 0,84), chữ L và hình tròn dùng Douglas–Peucker: {kieu}")

# ---------- 4. cả quy trình trên cảnh tổng hợp có đáp án
W, H = 640, 420
truth = np.zeros((H, W), np.uint8)                                  # 0 đường, 1 mái đỏ, 2 mái xanh, 3 mái sáng, 4 cây
img = np.zeros((H, W, 3), np.float32); img[:] = (122, 124, 100)
def fill(poly, col, cls):
    msk = np.zeros((H, W), np.uint8); cv2.fillPoly(msk, [np.array(poly, np.int32)], 1); img[msk == 1] = col; truth[msk == 1] = cls; return msk
houses = [([[40, 40], [160, 40], [160, 120], [40, 120]], (182, 106, 85), 1), ([[200, 50], [300, 50], [300, 130], [200, 130]], (170, 98, 80), 1),
          ([[350, 40], [470, 40], [470, 110], [350, 110]], (70, 110, 190), 2), ([[60, 200], [220, 200], [220, 330], [60, 330]], (218, 229, 190), 3)]
masks = [fill(p, c, k) for p, c, k in houses]
rot = cv2.boxPoints(((520, 300), (120, 70), 20)).astype(np.int32); masks.append(fill(rot.tolist(), (180, 104, 86), 1))
core = np.zeros((H, W), np.uint8); cv2.rectangle(core, (110, 240), (170, 290), 1, -1); img[core == 1] = (118, 122, 98)   # lõi lẫn màu đường trong mái sáng -> phải được lấp
tree = np.zeros((H, W), np.uint8)
for (cx, cy, rr) in [(320, 230, 38), (360, 260, 30), (420, 200, 34), (290, 360, 30), (600, 80, 30), (560, 170, 26)]: cv2.circle(tree, (cx, cy), rr, 1, -1)
tree[truth > 0] = 0; img[tree == 1] = (24, 40, 20); truth[tree == 1] = 4
tshade = np.zeros((H, W), np.uint8); cv2.circle(tshade, (360, 268), 18, 1, -1); tshade &= tree; img[tshade == 1] = (14, 22, 12)   # cây trong bóng (rất tối)
shadow = np.zeros((H, W), np.uint8); cv2.rectangle(shadow, (160, 50), (180, 128), 1, -1); cv2.rectangle(shadow, (470, 48), (488, 118), 1, -1)
shadow[(truth > 0)] = 0; img[shadow == 1] = (30, 32, 28)            # bóng nhà rơi trên mặt đường -> đường
img += rng.normal(0, 5, img.shape); rgba = np.dstack([np.clip(img, 0, 255).astype(np.uint8), np.full((H, W), 255, np.uint8)])
tay = [[[[380, 330], [460, 330], [460, 400], [380, 400]]]]          # một nhà số hoá tay ở chỗ mặt đường
r = js("const a = rd('a', Uint8Array), S = A2B.chayHet(a, 640, 420, {slic: {k: 900}}, {them: %s}); return {lop: S.lop, cls: S.cls, nSeg: S.nSeg, seg: S.seg, nLo: S.nLo, dtLo: S.dtLo, dtTay: S.dtTay, sangCay: S.sangCay, sangDuong: S.sangDuong,"
       "khoi: S.dg.khoi.map(d => ({k: d.kieu, n: d.pts.length, dt: d.dt, px: d.px})), mai1: S.dg.mai[1].map(d => ({k: d.kieu, n: d.pts.length})), tk: S.tk, ms: S.ms, ky: S.kyHieu.length, km: A2B.kmeans(A2B.thuNho(a, 640, 420, 160, 105), 160 * 105, 10, 4, 1).cum,"
       "mau: A2B.mauTai(A2B.moRGB(A2B.rgb3(a, 640 * 420), 640, 420, 7), 640, 420, 100, 80, 6)};" % json.dumps(tay), a=rgba)
lop = r["lop"].reshape(H, W); exp = truth.copy(); exp[core == 1] = 3
tm = np.zeros((H, W), np.uint8); cv2.fillPoly(tm, [np.array(tay[0][0], np.int32)], 1); exp[tm == 1] = 3
inner = cv2.erode((np.ones((H, W)) * 1).astype(np.uint8), np.ones((3, 3), np.uint8))
acc = {}
for k, ten in [(0, "đường"), (1, "mái đỏ"), (2, "mái xanh"), (3, "mái sáng + lõi lấp + số hoá tay"), (4, "cây")]:
    sel = cv2.erode((exp == k).astype(np.uint8), np.ones((7, 7), np.uint8)) == 1   # bỏ dải biên 3 px (ranh giới mềm do làm mờ, SLIC)
    acc[ten] = (lop[sel] == k).mean()
ok(all(v > 0.9 for v in acc.values()), "độ chính xác từng lớp (lõi, trừ dải biên 3 px): " + ", ".join(f"{k} {100 * v:.1f} %" for k, v in acc.items()))
ok(((lop == 4) & (tshade == 1)).sum() > 0.85 * tshade.sum() and ((lop == 0) & (shadow == 1)).sum() > 0.85 * shadow.sum(),
   f"cây trong bóng thành cây, bóng nhà trên mặt đường thành đường (gán bóng: {r['sangCay']} px → cây, {r['sangDuong']} px → đường)")
ok(r["nLo"] >= 1 and abs(r["dtLo"] - int(core.sum())) < 0.2 * int(core.sum()), f"lấp lỗ trong khối nhà: {r['nLo']} lỗ, {r['dtLo']} px (lõi thật {core.sum()} px)")
ok(abs(r["dtTay"] - int(tm.sum())) < 0.03 * int(tm.sum()), f"nhà số hoá tay thêm {r['dtTay']} px (đa giác {tm.sum()} px)")
kh = r["khoi"]; nHcn = sum(1 for d in kh if d["k"] == "hcn" and d["n"] == 4)
ok(len(kh) == 6 and nHcn >= 5, f"khối nhà: {len(kh)} đa giác (5 nhà + 1 số hoá tay), {nHcn} thành hình chữ nhật 4 đỉnh: " + ", ".join(f"{d['k']}/{d['n']}" for d in kh))
seg = r["seg"].reshape(H, W); nconn = 0
for s in range(0, r["nSeg"], 37):
    nn, _ = cv2.connectedComponents((seg == s).astype(np.uint8), connectivity=4); nconn += (nn - 1) == 1
ok(0.6 * 900 < r["nSeg"] < 1.3 * 900 and nconn == len(range(0, r["nSeg"], 37)), f"SLIC: {r['nSeg']} siêu điểm ảnh (k = 900), các siêu điểm ảnh kiểm tra đều liên thông")
ti = r["tk"]["ti"]; ok(abs(sum(ti) - 1) < 1e-9 and r["ky"] > 0, "thống kê: tỉ lệ các lớp " + ", ".join(f"{100 * v:.1f} %" for v in ti) + f"; {r['ky']} ký hiệu cây; chạy {r['ms']} ms")
km = r["km"]; ok(len(km) == 10 and abs(sum(c["ti"] for c in km) - 1) < 1e-9 and km[0]["ti"] >= km[-1]["ti"], "K-means 10 cụm trên CIELAB: tỉ lệ cộng lại 100 %, xếp giảm dần, cụm lớn nhất " + f"{100 * km[0]['ti']:.1f} % màu {km[0]['rgb']}")
ok(r["mau"]["lop"] == 1 and abs(r["mau"]["v"] - 182) < 8, f"lấy mẫu màu 13 × 13 trên mái đỏ: RGB {r['mau']['rgb']}, HSV ({r['mau']['h']}, {r['mau']['s']}, {r['mau']['v']}) → luật mái đỏ")
# ---------- 5. tốc độ trên ảnh 1600 × 1200 (gần 2 triệu điểm ảnh)
big = cv2.resize(rgba, (1600, 1200), interpolation=cv2.INTER_NEAREST)
r = js("const a = rd('a', Uint8Array), S = A2B.chayHet(a, 1600, 1200, {}); return {ms: S.ms, n: S.nSeg};", a=big)
ok(r["ms"] < 30000, f"ảnh 1600 × 1200: cả quy trình {r['ms'] / 1000:.1f} s, {r['n']} siêu điểm ảnh")
print("TẤT CẢ ĐẠT" if loi == 0 else f"CÓ {loi} LỖI")
