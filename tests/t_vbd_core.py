# Bản 3.23: kiểm lõi vùng biến động (vbd_core.js) bằng dữ liệu giả có đáp án: vùng liền 8 hướng, diện tích, tâm, điểm đại diện trong
# vùng chữ U, lọc diện tích; mặt nước ổn định / nước -> đất / đất -> nước; kho chuỗi theo khối; điểm gãy trên chuỗi có mùa vụ (bậc nhảy,
# bắt đầu giảm dần, xu thế đều, không đổi, có mây sót), đối chiếu numpy (bình phương nhỏ nhất) và thời điểm gãy thật.
import json, subprocess, os, math
import numpy as np
from scipy import ndimage
D = os.path.dirname(os.path.abspath(__file__)); CORE = os.path.join(D, "..", "vbd_core.js")
if not os.path.exists(CORE): CORE = os.path.join(D, "..", "src", "vbd_core.js")
loi = 0
def ok(c, m):
    global loi
    print(("  ok  " if c else "  LỖI ") + m)
    if not c: loi += 1
def js(code, data=None):
    r = subprocess.run(["node", "-e", f"const V = require({json.dumps(CORE)}); const DATA = JSON.parse(require('fs').readFileSync(0, 'utf8')); const R = (() => {{ {code} }})(); console.log(JSON.stringify(R, (k, v) => typeof v === 'number' && !isFinite(v) ? null : (v && v.buffer instanceof ArrayBuffer ? Array.from(v) : v)));"],
                       input=json.dumps(data), capture_output=True, text=True)
    if r.returncode: print(r.stderr[-2000:]); raise SystemExit(1)
    return json.loads(r.stdout)

# 1. vùng liền 8 hướng = scipy.ndimage.label (cấu trúc 3×3), diện tích, tâm, khung bao
rng = np.random.default_rng(323)
w, h = 60, 45; m = (rng.random((h, w)) < 0.18).astype(np.uint8)
r = js("const L = V.nhan(DATA.m, DATA.w, DATA.h); const R = V.vung(L, DATA.w, DATA.h, {dtHang: DATA.dt}); return {n: L.n, ds: R.ds, off: R.off, px: R.px};", {"m": m.ravel().tolist(), "w": w, "h": h, "dt": (100 + np.arange(h)).tolist()})
lab, n = ndimage.label(m, structure=np.ones((3, 3)))
ok(r["n"] == n, f"số vùng liền 8 hướng = scipy.ndimage.label: {r['n']} / {n}")
dtH = (100 + np.arange(h)).astype(float)
sz = sorted([(dtH[np.nonzero(lab == k)[0]].sum(), k) for k in range(1, n + 1)], key=lambda q: (-q[0], q[1]))
ok(all(abs(d["dt"] - s[0]) < 1e-6 for d, s in zip(r["ds"], sz)), "diện tích từng vùng (theo diện tích điểm ảnh từng hàng) khớp, xếp giảm dần")
d0 = r["ds"][0]; ys, xs = np.nonzero(lab == sz[0][1]); wt = dtH[ys]
ok(abs(d0["x"] - ((xs + 0.5) * wt).sum() / wt.sum()) < 1e-9 and abs(d0["y"] - ((ys + 0.5) * wt).sum() / wt.sum()) < 1e-9 and d0["bb"] == [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1],
   "tâm theo diện tích và khung bao của vùng lớn nhất khớp numpy")
px0 = set(r["px"][r["off"][0]:r["off"][1]]); ok(px0 == set((ys * w + xs).tolist()) and d0["dai"] in px0, "danh sách điểm ảnh của vùng đúng; điểm đại diện thuộc vùng")

# 2. vùng chữ U: tâm rơi ra ngoài, điểm đại diện vẫn trong vùng; lọc diện tích tối thiểu
U = np.zeros((20, 20), np.uint8); U[2:18, 2:5] = 1; U[2:18, 15:18] = 1; U[15:18, 2:18] = 1; U[0, 19] = 1
r = js("const L = V.nhan(DATA.m, 20, 20); return V.vung(L, 20, 20, {minDt: 5}).ds;", {"m": U.ravel().tolist()})
d = r[0]; cx, cy = int(d["x"]), int(d["y"])
ok(len(r) == 1 and U[cy, cx] == 0 and U.ravel()[d["dai"]] == 1, f"vùng chữ U: tâm ({d['x']:.1f}, {d['y']:.1f}) nằm ngoài vùng, điểm đại diện nằm trong; ô lẻ 1 điểm ảnh bị lọc (< 5)")

# 3. mặt nước
r = js("return Array.from(V.nuocKy(DATA.w.map(a => Uint8Array.from(a)), 6, 50));", {"w": [[90, 90, 10, 255, 80, 60], [80, 20, 70, 60, 30, 70], [70, 10, 90, 70, 90, 55]]})
ok(r == [1, 2, 3, 1, 0, 1], f"mặt nước: nước cả 3 năm = ổn định; nước → đất; đất → nước; năm đầu không có quan sát thì xét các năm có quan sát; nước đầu, cuối nhưng khô 1/3 số năm (< 75 %) không tính là ổn định: {r}")

# 4. kho chuỗi gộp khối 2 × 2
r = js("""const K = V.kho(5, 4, 2), a = new Float32Array(20).fill(NaN); a[0] = 0.5; a[1] = 0.7; a[6] = 0.1; a[19] = -0.2; V.khoThem(K, '2024-02-01', 2024.09, a);
  const b = new Float32Array(20).fill(NaN); b[19] = 0.4; V.khoThem(K, '2024-01-01', 2024.0, b); V.khoXep(K);
  return {wb: K.wb, hb: K.hb, ngay: K.ngay.map(e => e.ngay), a0: Array.from(K.ngay[1].a), c1: V.chuoi(K, [0, 1, 6], {phuMin: 0}), c2: V.chuoi(K, [19, 0], {phuMin: 0.6}), f: V.khoF(1000, 800, 100, 50 * 1048576), s: K.s, ...(() => { const D = V.kho(2, 1, 1); V.khoThem(D, '2020-01-01', 2020, Float32Array.from([-7.0, -25])); V.khoThem(D, '2020-02-01', 2020.1, Float32Array.from([-13.01, NaN])); return {sdb: D.s, vdb: V.chuoi(D, [0], {phuMin: 0}).v[1]}; })()};""")
ok(r["wb"] == 3 and r["hb"] == 2 and r["ngay"] == ["2024-01-01", "2024-02-01"] and abs(r["a0"][0] / r["s"] - 0.4333) < 3e-4 and abs(r["a0"][5] / r["s"] + 0.2) < 3e-4 and abs(r["c1"]["v"][0] - 0.4333) < 3e-4 and abs(r["c2"]["v"][0] - 0.11665) < 3e-4 and abs(r["s"] - 32767 / 8) < 1e-6 and r["sdb"] < 200 and abs(r["vdb"] + 13.01) < 0.01 and r["c2"]["ngay"] == ["2024-02-01"] and r["f"] == 2,
   "kho: trung bình khối 2 × 2 (hệ số theo độ lớn giá trị; dB không bị cắt), sắp theo ngày, chuỗi của nhóm điểm ảnh, bỏ ngày chỉ có nửa nhóm có số liệu (phủ < 60 %); cỡ khối vừa 50 MB cho 1000 × 800 × 100 ngày = 2")

# 5. điểm gãy trên chuỗi có mùa
def sinh(kind, n=72, noise=0.03, tB=2025.27, seed=1):
    g = np.random.default_rng(seed); t = np.sort(2024 + 2 * g.random(n))
    y = 0.55 + 0.12 * np.sin(2 * np.pi * t) + 0.05 * np.cos(4 * np.pi * t)
    if kind == "step": y = y - 0.35 * (t >= tB)
    if kind == "dan": y = y - 0.5 * np.maximum(0, t - tB)
    if kind == "deu": y = y - 0.15 * (t - 2024)
    return t, y + noise * g.standard_normal(n)
ket = {}
for kind in ["khong", "step", "dan", "deu"]:
    hits = []
    for s in range(12):
        t, y = sinh(kind, seed=100 + s)
        if kind == "step" and s % 3 == 0: y[10] -= 0.5; y[40] += 0.45        # mây sót
        R = js("return V.timGay(DATA.t, DATA.y);", {"t": t.tolist(), "y": y.tolist()})
        hits.append(R)
    ket[kind] = hits
ok(sum(R["kieu"] == "khong" for R in ket["khong"]) >= 10, "chuỗi chỉ có mùa vụ + nhiễu: không báo thay đổi (≥ 10/12): " + ",".join(R["kieu"] for R in ket["khong"]))
st = ket["step"]; good = [R for R in st if R["kieu"] == "dot_ngot" and R["tTruoc"] <= 2025.27 + 1e-9 <= R["tSau"] + 0.02]
ok(len(good) >= 11 and all(abs(R["muc"] + 0.35) < 0.07 for R in good), f"bậc nhảy −0.35 ngày 2025.27 (9/4/2025): báo «đột ngột», khoảng [quan sát trước, quan sát sau] chứa ngày thật, mức ≈ −0.35 ({len(good)}/12)")
ok(sum(R["nLoai"] >= 2 for R in st[::3]) >= 3, "mây sót (2 lần quan sát lệch ±0.45): bị loại ngoại lai")
dn = ket["dan"]; gd = [R for R in dn if R["kieu"] == "dan" and abs((R["tTruoc"] + R["tSau"]) / 2 - 2025.27) < 0.12]
ok(len(gd) >= 9 and all(abs(R["doc"] + 0.5) < 0.15 for R in gd), f"bắt đầu giảm dần từ 2025.27 (−0.5/năm): báo «bắt đầu dần», thời điểm lệch < 0.12 năm, độ dốc ≈ −0.5 ({len(gd)}/12)")
de = ket["deu"]; ok(sum(R["kieu"] == "deu" and abs(R["doc"] + 0.15) < 0.05 for R in de) >= 9, "xu thế đều −0.15/năm: báo «đều suốt kỳ», độ dốc ≈ −0.15: " + ",".join(R["kieu"] for R in de))
# hệ số mô hình bậc nhảy = numpy lstsq với cùng τ và bậc điều hoà
t, y = sinh("step", seed=7); R = js("return V.timGay(DATA.t, DATA.y);", {"t": t.tolist(), "y": y.tolist()})
K = R["mh"]["K"]; tau = R["mh"]["tau"]; cols = [np.ones_like(t)] + [f(2 * np.pi * k * t) for k in range(1, K + 1) for f in (np.cos, np.sin)] + [(t >= tau).astype(float)]
idx = R["giu"]; X = np.column_stack(cols)[idx]; b = np.linalg.lstsq(X, y[idx], rcond=None)[0]
ok(np.allclose(b, R["mh"]["beta"], atol=1e-8), f"hệ số mô hình (điều hoà bậc {K} + bậc nhảy) = numpy lstsq: {np.round(b, 4).tolist()}")
r = js("return V.timGay([2020, 2021, 2022], [0.1, 0.2, 0.3]);"); ok(r["kieu"] == "it", "dưới 8 lần quan sát: «quá ít»")
r = js("return V.buocNam([2019, 2020, 2021, 2022], [0.6, 0.62, 0.3, 0.31]);"); ok(r["iTruoc"] == 1 and r["iSau"] == 2 and abs(r["muc"] + 0.32) < 1e-9, "ảnh tổng hợp năm: bước lớn nhất 2020 → 2021")
print("TẤT CẢ ĐẠT" if loi == 0 else f"CÓ {loi} LỖI")
