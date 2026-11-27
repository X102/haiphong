# Bản 3.21: đối chiếu lõi Giám sát (gs_core.js) với numpy/scipy: phân vị, phép tổng hợp, Theil–Sen, Mann–Kendall (có trùng hạng),
# xu thế từng điểm ảnh, thống kê vùng có trọng số, diện tích theo ngưỡng, tần suất và chuyển đổi mặt nước.
import json, subprocess, os, math
import numpy as np
from scipy import stats
D = os.path.dirname(os.path.abspath(__file__)); CORE = os.path.join(D, "..", "gs_core.js")
if not os.path.exists(CORE): CORE = os.path.join(D, "..", "src", "gs_core.js")
loi = 0
def ok(c, m):
    global loi
    print(("  ok  " if c else "  LỖI ") + m)
    if not c: loi += 1
rng = np.random.default_rng(321)
def js(code):
    return json.loads(subprocess.run(["node", "-e", f"const G = require({json.dumps(CORE)}); const R = (() => {{ {code} }})(); console.log(JSON.stringify(R, (k, v) => typeof v === 'number' && !isFinite(v) ? null : v));"],
                                     capture_output=True, text=True, check=True).stdout)
# 1. phân vị, phép tổng hợp
a = rng.normal(0.3, 0.2, 37).round(4).tolist()
r = js(f"const a = {json.dumps(a)}; return ['tv','tb','min','max','p10','p25','p75','p90','std','n'].map(k => G.gop(Float64Array.from(a), a.length, k));")
ky = [np.median(a), np.mean(a), np.min(a), np.max(a), np.percentile(a, 10), np.percentile(a, 25), np.percentile(a, 75), np.percentile(a, 90), np.std(a, ddof=1), len(a)]
ok(all(abs(x - y) < 1e-9 for x, y in zip(r, ky)), "phép tổng hợp trùng numpy (trung vị, TB, min, max, p10, p25, p75, p90, độ lệch chuẩn, n)")
ok(js("return [G.gop(new Float64Array(0), 0, 'tv'), G.gop(Float64Array.from([5]), 1, 'std')]") == [None, None], "không có quan sát: NaN; một quan sát: độ lệch chuẩn NaN")
# 2. Theil–Sen, Mann–Kendall
for lan in range(3):
    n = int(rng.integers(8, 30)); x = np.arange(2000, 2000 + n).astype(float); y = (0.01 * (x - 2000) * rng.choice([-1, 1]) + rng.normal(0, 0.05, n)).round(3)
    y[rng.integers(0, n)] = y[rng.integers(0, n)]                      # có giá trị trùng
    r = js(f"const s = G.sen({json.dumps(x.tolist())}, {json.dumps(y.tolist())}), m = G.mk({json.dumps(y.tolist())}); return [s.b, s.a, m.S, m.p, m.tau];")
    ts = stats.theilslopes(y, x)
    # Mann–Kendall chuẩn (Hirsch 1982), trùng hạng
    S = sum(np.sign(y[j] - y[i]) for i in range(n - 1) for j in range(i + 1, n))
    _, c = np.unique(y, return_counts=True); vs = (n * (n - 1) * (2 * n + 5) - sum(t * (t - 1) * (2 * t + 5) for t in c)) / 18
    Z = (S - 1) / math.sqrt(vs) if S > 0 else (S + 1) / math.sqrt(vs) if S < 0 else 0; p = 2 * (1 - stats.norm.cdf(abs(Z)))
    ok(abs(r[0] - ts.slope) < 1e-9 and abs(r[1] - ts.intercept) < 1e-9 and r[2] == S and abs(r[3] - p) < 1e-6,
       f"Sen b = {r[0]:.5f} (scipy {ts.slope:.5f}), chặn {r[1]:.3f}; MK S = {r[2]}, p = {r[3]:.4g} (đối chiếu {p:.4g}), n = {n}")
# 3. xu thế từng điểm ảnh
K, N = 9, 50; x = list(range(2017, 2017 + K)); cot = rng.normal(0, 1, (K, N)) + np.outer(np.arange(K) * 0.2, rng.choice([-1, 0, 1], N)); cot[2, 5] = np.nan
r = js(f"const x = {json.dumps(x)}, c = {json.dumps(np.where(np.isnan(cot), None, cot).tolist())}.map(r => Float32Array.from(r.map(v => v == null ? NaN : v))); const R = G.xuTheDiem(x, c, null); return [Array.from(R.b), Array.from(R.p), Array.from(R.n)];")
bad = 0
for i in range(N):
    yy = cot[:, i]; mm = ~np.isnan(yy); s = stats.theilslopes(yy[mm], np.array(x, float)[mm]).slope
    if abs(r[0][i] - s) > 1e-5: bad += 1
ok(bad == 0 and r[2][5] == K - 1, f"xu thế Sen từng điểm ảnh trùng scipy ({N} điểm ảnh, một ô trống)")
sig = sum(1 for i in range(N) if r[1][i] < 0.05)
ok(0 < sig < N, f"p Mann–Kendall từng điểm ảnh: {sig}/{N} điểm có xu thế rõ (p < 0.05)")
# 4. thống kê vùng có trọng số, diện tích theo ngưỡng
w, h = 6, 5; v = rng.normal(0.2, 0.3, w * h); v[3] = np.nan; m = (rng.random(w * h) > 0.2).astype(int); ra = (np.arange(h) + 1) * 100.0
r = js(f"const v = Float32Array.from({json.dumps(np.where(np.isnan(v), None, v).tolist())}.map(x => x == null ? NaN : x)); const m = Uint8Array.from({json.dumps(m.tolist())}), ra = Float64Array.from({json.dumps(ra.tolist())}); const s = G.thongKe(v, m, ra, {w}); return [s.tb, s.tv, s.p10, s.p90, s.n, s.ha, G.dienTich(v, m, ra, {w}, 0.1, '>'), G.dienTich(v, m, ra, {w}, 0.1, '<')];")
vv = np.float32(v).astype(float); sel = (m == 1) & ~np.isnan(vv); wt = np.repeat(ra, w)[sel]
ok(abs(r[0] - np.average(vv[sel], weights=wt)) < 1e-6 and abs(r[1] - np.median(vv[sel])) < 1e-6 and abs(r[2] - np.percentile(vv[sel], 10)) < 1e-6 and r[4] == sel.sum() and abs(r[5] - wt.sum() / 1e4) < 1e-9,
   "thống kê vùng: TB có trọng số diện tích, trung vị, p10, số điểm ảnh, diện tích")
ok(abs(r[6] - np.repeat(ra, w)[sel & (vv > 0.1)].sum() / 1e4) < 1e-9 and abs(r[7] - np.repeat(ra, w)[sel & (vv < 0.1)].sum() / 1e4) < 1e-9, "diện tích theo ngưỡng (> và <)")
# 5. mặt nước
M = [[1, 1, 0, 0, 255, 1], [1, 0, 1, 0, 255, 255], [1, 0, 1, 0, 255, 0]]
r = js(f"const M = {json.dumps(M)}.map(a => Uint8Array.from(a)); const R = G.nuoc(M, null); return [Array.from(R.ts), Array.from(R.cd)];")
ok(all(abs(u - v) < 1e-6 for u, v in zip(r[0][:4], [1, 1 / 3, 2 / 3, 0])) and r[0][4] is None and r[0][5] == 0.5 and r[1] == [1, 2, 3, 4, 0, 2], "tần suất nước, chuyển đổi: giữ nước, nước → đất, đất → nước, giữ đất; bỏ kỳ không có dữ liệu")

# 6. bản 3.21.2: Mann–Kendall và Sen theo mùa (Hirsch 1982), xu thế từng điểm ảnh theo mùa
from itertools import combinations
x = [2018 + (k + 0.5) / 12 for k in range(60)]; mua = [k % 12 + 1 for k in range(60)]
y = (0.3 + 0.25 * np.sin(2 * np.pi * (np.arange(60) % 12) / 12) - 0.01 * np.arange(60) / 12 + rng.normal(0, 0.01, 60)).round(3); y[[3, 17, 40]] = np.nan
r = js(f"const y = {json.dumps([None if np.isnan(v) else v for v in y])}.map(v => v == null ? NaN : v); return [G.mkMua(y, {json.dumps(mua)}), G.senMua({json.dumps(x)}, y, {json.dumps(mua)}), G.mk(y), G.sen({json.dumps(x)}, y)];")
S = 0; vs = 0; sl = []
for m in range(1, 13):
    ks = [k for k in range(60) if mua[k] == m and not np.isnan(y[k])]; v = y[ks]; n = len(v)
    S += sum(np.sign(v[j] - v[i]) for i, j in combinations(range(n), 2)); _, c = np.unique(v, return_counts=True)
    vs += (n * (n - 1) * (2 * n + 5) - sum(t * (t - 1) * (2 * t + 5) for t in c)) / 18
    sl += [(y[b] - y[a]) / (x[b] - x[a]) for a, b in combinations(ks, 2)]
Z = (S - 1) / math.sqrt(vs) if S > 0 else (S + 1) / math.sqrt(vs) if S < 0 else 0; pz = 2 * (1 - stats.norm.cdf(abs(Z)))
ok(r[0]["S"] == S and abs(r[0]["p"] - pz) < 1e-6 and abs(r[1]["b"] - np.median(sl)) < 1e-9,
   f"Mann–Kendall theo mùa S = {S}, p = {pz:.2e}; Sen theo mùa {np.median(sl):.4f}/năm (đúng −0.01): khử được chu kỳ mùa (Sen thường {r[3]['b']:.4f}, p thường {r[2]['p']:.2f})")
cot = np.stack([y + rng.normal(0, 0.005, 60) * j for j in range(4)], 1)
r2 = js(f"const c = {json.dumps([[None if np.isnan(v) else float(v) for v in row] for row in cot])}.map(r => Float32Array.from(r.map(v => v == null ? NaN : v))); const R = G.xuTheDiemMua({json.dumps(x)}, c, null, {json.dumps(mua)}); return [Array.from(R.b), Array.from(R.p)];")
bad = 0
for j in range(4):
    yy = np.float32(cot[:, j]).astype(float); S = 0; vs = 0; sl = []
    for m in range(1, 13):
        ks = [k for k in range(60) if mua[k] == m and not np.isnan(yy[k])]; n = len(ks)
        S += sum(np.sign(yy[b] - yy[a]) for a, b in combinations(ks, 2)); vs += n * (n - 1) * (2 * n + 5) / 18; sl += [(yy[b] - yy[a]) / (x[b] - x[a]) for a, b in combinations(ks, 2)]
    Z = (S - 1) / math.sqrt(vs) if S > 0 else (S + 1) / math.sqrt(vs) if S < 0 else 0
    if abs(r2[0][j] - np.median(sl)) > 1e-5 or abs(r2[1][j] - 2 * (1 - stats.norm.cdf(abs(Z)))) > 1e-5: bad += 1
ok(bad == 0, "xu thế từng điểm ảnh theo mùa trùng tính lại (4 điểm ảnh, có ô trống)")
# 7. kỳ bất thường: chuỗi diện tích nước thật (báo cáo thử Caspi 2018-2025, km²; 0 = tháng không có ảnh)
v = [0,1,0,0,2.27,2.31,2.31,2.31,2.25,2.22,0,2.25,2.31,0,3.65,2.21,2.24,2.24,2.22,2.21,2.24,2.2,2.22,2.25,0.28,2.17,2.18,2.17,2.25,2.19,2.21,2.17,2.17,2.16,2.15,2.22,2.13,2.16,0,2.14,2.16,2.16,2.16,2.13,2.12,2.09,2.13,3.17,2.04,1.99,2.02,1.99,2.13,1.98,1.98,0.925,1.95,1.97,1.89,1.81,1.9,1.91,1.88,0,1.89,1.89,1.86,1.85,1.84,1.85,1.82,1.85,1.07,1.79,1.78,1.8,0,1.8,1.78,1.74,1.73,1.72,0.551,1.73,1.7,0.486,1.47,1.69,1.67,1.67,1.65,1.65,1.64,1.65,2.98,1.63]
lab = [f"{2018 + k // 12}-{k % 12 + 1:02d}" for k in range(96)]
r = js(f"const y = {json.dumps(v)}.map(v => v ? v : NaN); return Array.from(G.ngoaiLai(y, 5, 0.1));")
bl = [lab[k] for k in range(96) if r[k]]
ok({"2019-03", "2020-01", "2021-12", "2022-08", "2024-01", "2024-11", "2025-02", "2025-11"} <= set(bl) and not ({"2018-06", "2023-06", "2025-12", "2025-10", "2024-12"} & set(bl)),
   "kỳ bất thường trên chuỗi thật: " + ", ".join(bl))
# 8. mảng liền nhau: diện tích, tâm, so với scipy.ndimage.label
from scipy import ndimage
mk_ = (rng.random((40, 50)) > 0.7).astype(np.uint8); ra = np.linspace(100, 140, 40)
r = js(f"const m = Uint8Array.from({json.dumps(mk_.ravel().tolist())}); return G.thanhPhan(m, 50, 40, Float64Array.from({json.dumps(ra.tolist())}));")
lb, n = ndimage.label(mk_); has = sorted([(ra[:, None].repeat(50, 1)[lb == i].sum() / 1e4) for i in range(1, n + 1)], reverse=True)
i0 = np.argmax([(lb == i).sum() * 0 + ra[:, None].repeat(50, 1)[lb == i].sum() for i in range(1, n + 1)]) + 1
yy, xx = np.nonzero(lb == i0); wt = ra[yy]; cx = ((xx + 0.5) * wt).sum() / wt.sum(); cy = ((yy + 0.5) * wt).sum() / wt.sum()
ok(len(r) == n and all(abs(a["ha"] - b) < 1e-9 for a, b in zip(r, has)) and abs(r[0]["cx"] - cx) < 1e-9 and abs(r[0]["cy"] - cy) < 1e-9, f"mảng liền nhau 4 hướng: {n} mảng = scipy.ndimage.label, diện tích và tâm đúng")
print("TẤT CẢ ĐẠT" if not loi else f"{loi} LỖI")
