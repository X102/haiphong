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
print("TẤT CẢ ĐẠT" if not loi else f"{loi} LỖI")
