# Bản 3.22: kiểm lõi đo dịch chuyển đường bờ (dsas_core.js) bằng đường bờ giả có đáp án: bờ thẳng lùi đều, hồ tròn thu hẹp,
# bờ nửa bồi nửa lở, ao nhỏ bị bỏ, mây che một phần; thống kê mặt cắt đối chiếu scipy.stats.linregress.
import json, subprocess, os, math
import numpy as np
from scipy import stats
D = os.path.dirname(os.path.abspath(__file__)); CORE = os.path.join(D, "..", "dsas_core.js")
if not os.path.exists(CORE): CORE = os.path.join(D, "..", "src", "dsas_core.js")
loi = 0
def ok(c, m):
    global loi
    print(("  ok  " if c else "  LỖI ") + m)
    if not c: loi += 1
def js(code):
    r = subprocess.run(["node", "-e", f"const S = require({json.dumps(CORE)}); const R = (() => {{ {code} }})(); console.log(JSON.stringify(R, (k, v) => typeof v === 'number' && !isFinite(v) ? null : v));"], capture_output=True, text=True)
    if r.returncode: print(r.stderr[-2000:]); raise SystemExit(1)
    return json.loads(r.stdout)

# 1. thống kê một mặt cắt = linregress
rng = np.random.default_rng(322)
xs = (2015 + np.arange(9) + 0.5).tolist(); d = (3.2 * (np.array(xs) - 2015) + rng.normal(0, 4, 9)).round(3).tolist(); d[3] = None
r = js(f"return S.thongKe({json.dumps(xs)}, {json.dumps([v if v is not None else 'NaN' for v in d])}.map(Number));")
x = np.array([a for a, b in zip(xs, d) if b is not None]); y = np.array([b for b in d if b is not None]); lr = stats.linregress(x, y)
ok(r["n"] == 8 and abs(r["lrr"] - lr.slope) < 1e-9 and abs(r["lr2"] - lr.rvalue ** 2) < 1e-9 and abs(r["lse"] - lr.stderr) < 1e-9 and abs(r["lci"] - stats.t.ppf(0.975, 6) * lr.stderr) < 2e-3 * lr.stderr,
   f"LRR {r['lrr']:.4f} = linregress {lr.slope:.4f}; R² {r['lr2']:.4f}; sai số chuẩn {r['lse']:.4f}; khoảng tin cậy 95 % (t 6 bậc tự do) {r['lci']:.4f}")
ok(abs(r["nsm"] - (y[-1] - y[0])) < 1e-9 and abs(r["sce"] - (y.max() - y.min())) < 1e-9 and abs(r["epr"] - (y[-1] - y[0]) / (x[-1] - x[0])) < 1e-9, "NSM, SCE, EPR đúng định nghĩa DSAS (bỏ thời điểm thiếu số liệu)")
ok(all(abs(js(f"return S.tKy({k});") - stats.t.ppf(0.975, k)) < 0.01 for k in (1, 2, 5, 10, 30, 45, 100)), "giá trị t 95 % theo bậc tự do khớp scipy (sai < 0.01)")

# 2. bờ thẳng lùi đều 3 điểm ảnh/năm về phía nước (nước thu hẹp)
r = js("""const w = 200, h = 150, ky = []; for (let y = 2016; y <= 2024; y++) { const v = new Float32Array(w * h), x0 = 120 - 3 * (y - 2016);
  for (let i = 0; i < w * h; i++) v[i] = (i % w) + 0.5 < x0 ? 1 : 0; ky.push({x: y + 0.5, v}); }
  const R = S.chay({w, h, ky, buoc: 10, L: 60, tron: 6, minPx: 30, minDai: 20}), m = R.mc.filter(q => q.lrr === q.lrr && q.p[1] > 15 && q.p[1] < 135);
  return {nBo: R.bo.map(b => b.length), nBase: R.base.length, n: m.length, lrr: m.map(q => q.lrr), nsm: m.map(q => q.nsm), r2: Math.min(...m.map(q => q.lr2)), huong: m.map(q => q.nv[0]), sce: m.map(q => q.sce)};""")
ok(all(n == 1 for n in r["nBo"]) and r["nBase"] == 1 and r["n"] >= 10, f"mỗi năm một đường bờ, một đường cơ sở, {r['n']} mặt cắt (bước 10 điểm ảnh)")
ok(all(abs(v - 3) < 1e-6 for v in r["lrr"]) and all(abs(v - 24) < 1e-6 for v in r["nsm"]) and r["r2"] > 0.9999 and all(abs(v + 1) < 1e-9 for v in r["huong"]),
   f"bờ thẳng: LRR = +3 điểm ảnh/năm (bờ tiến về phía nước, dấu dương), NSM = 24, R² = 1, mặt cắt vuông góc hướng ra nước (n = {r['huong'][0]})")

# 3. hồ tròn thu hẹp 2 điểm ảnh/năm: mọi mặt cắt hướng vào tâm, LRR = +2
r = js("""const w = 220, h = 220, ky = []; for (let y = 2018; y <= 2025; y++) { const v = new Float32Array(w * h), R0 = 80 - 2 * (y - 2018);
  for (let i = 0; i < w * h; i++) { const x = (i % w) + 0.5 - 110, yy = Math.floor(i / w) + 0.5 - 110; v[i] = Math.hypot(x, yy) < R0 ? 1 : 0; } ky.push({x: y + 0.5, v}); }
  const R = S.chay({w, h, ky, buoc: 8, L: 40, tron: 4, minPx: 30}), m = R.mc.filter(q => q.lrr === q.lrr);
  return {n: m.length, nTong: R.mc.length, lrr: m.map(q => q.lrr), vao: m.map(q => (q.nv[0] * (110 - q.p[0]) + q.nv[1] * (110 - q.p[1])) / Math.hypot(110 - q.p[0], 110 - q.p[1])), tt: S.tomTat(R.mc)};""")
lrr = np.array(r["lrr"])
ok(r["n"] >= 0.95 * r["nTong"] and abs(np.median(lrr) - 2) < 0.05 and np.all(np.abs(lrr - 2) < 0.25) and min(r["vao"]) > 0.98,
   f"hồ tròn: {r['n']}/{r['nTong']} mặt cắt, LRR trung vị {np.median(lrr):.3f} (đáp án 2), mọi mặt cắt hướng vào tâm hồ (cos ≥ {min(r['vao']):.3f})")
ok(r["tt"]["nTien"] == r["n"] and r["tt"]["nLui"] == 0 and abs(r["tt"]["tv"] - 2) < 0.05, f"tóm tắt: {r['tt']['nTien']} mặt cắt bờ tiến có ý nghĩa, 0 lùi")

# 4. bờ nửa bồi nửa lở + ao nhỏ trên đất + mây che một phần ở một năm
r = js("""const w = 240, h = 160, ky = []; for (let y = 2016; y <= 2023; y++) { const v = new Float32Array(w * h), t = y - 2016;
  for (let i = 0; i < w * h; i++) { const x = (i % w) + 0.5, yy = Math.floor(i / w) + 0.5, x0 = yy < 80 ? 100 - 4 * t : 100 + 4 * t;
    v[i] = x < x0 ? 1 : 0; if (Math.hypot(x - 200, yy - 40) < 3) v[i] = 1; if (y === 2020 && yy > 20 && yy < 50 && x > 60 && x < 140) v[i] = NaN; }
  ky.push({x: y + 0.5, v}); }
  const R = S.chay({w, h, ky, buoc: 8, L: 50, tron: 4, minPx: 40, minDai: 15}), m = R.mc.filter(q => q.lrr === q.lrr);
  const tren = m.filter(q => q.p[1] > 10 && q.p[1] < 70), duoi = m.filter(q => q.p[1] > 90 && q.p[1] < 150), may = m.filter(q => q.p[1] > 25 && q.p[1] < 45);
  return {ao: R.bo.map(b => b.filter(pl => pl.every(p => Math.hypot(p[0] - 200, p[1] - 40) < 6)).length), tren: tren.map(q => q.lrr), duoi: duoi.map(q => q.lrr), mayN: may.map(q => q.n), nong: S.doanNong(R.mc, 2, 3).map(d => [d.dau, d.n, +d.tb.toFixed(3)])};""")
ok(sum(r["ao"]) == 0, "ao nhỏ (≈ 28 điểm ảnh) trên đất bị bỏ, không thành đường bờ")
ok(all(abs(v - 4) < 0.15 for v in r["tren"]) and all(abs(v + 4) < 0.15 for v in r["duoi"]), f"nửa trên bờ tiến +4, nửa dưới bờ lùi −4 điểm ảnh/năm ({len(r['tren'])} và {len(r['duoi'])} mặt cắt; mặt cắt hơi xiên cạnh chỗ mây lệch ≤ 3 %)")
ok(r["mayN"] and all(n == 7 for n in r["mayN"]), f"mây che năm 2020: các mặt cắt qua chỗ mây dùng 7/8 thời điểm, vẫn đúng tốc độ")
ok(len(r["nong"]) >= 2 and r["nong"][0][0] * r["nong"][1][0] < 0, f"đoạn nóng: một đoạn bồi và một đoạn lở liên tiếp: {r['nong'][:2]}")

print("TẤT CẢ ĐẠT" if not loi else f"{loi} LỖI")
