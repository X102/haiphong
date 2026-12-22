# Bản 3.37: dữ liệu InFORM giả, dựng bằng CHÍNH các hàm của colab/HF_INFORM_cell.py. Đáp án: phía đông kinh độ trung bình có embedding B,
# tốc độ -8 mm/năm, cụm 1; phía tây embedding A, +2 mm/năm, cụm 6; dải giữa không có điểm (mặt nước).
import json, pathlib
import numpy as np
D = pathlib.Path(__file__).resolve().parent.parent; ns = {}
exec(compile((D / "colab" / "HF_INFORM_cell.py").read_text(encoding="utf-8"), "HF_INFORM", "exec"), ns)
OUT = pathlib.Path("/tmp/fx/data"); T = OUT / "inform"; r = np.random.default_rng(0)
lon, lat = (v.ravel() for v in np.meshgrid(np.arange(106.53, 106.66, .0008), np.arange(20.87, 20.98, .00075)))
G = (106.592, 106.598); k = (lon < G[0]) | (lon > G[1]); lon, lat = lon[k], lat[k]; dong = lon > G[1]
A, B = r.normal(size=(2, 128)); E = (np.where(dong[:, None], B, A) + r.normal(0, .03, (len(lon), 128))).astype(np.float32)
pj = ns["if_phep_chieu"]([E]); cl = {}
for sp in ("des91", "asc55"):
    g, o, dem, vt, P, cl[sp] = ns["if_xuat_sp"](sp, E, lon, lat, pj, str(T))
lay = lambda v: np.where(vt >= 0, v[np.maximum(vt, 0)], np.nan).reshape(g["h"], g["w"])
u = lay(ns["if_tb_o"](o, np.where(dong, -8., 2.), g))
ns["if_cog"](ns["if_byte"](u, *ns["IF_KG"]), g, str(T / "insar_u.tif")); ns["if_cog"](np.where(np.isfinite(u), np.where(u < -3, 1, 6), 0).astype(np.uint8), g, str(T / "insar_cum.tif"), ov="MODE")
nam = [2019, 2020, 2021, 2022, 2023]
lop = [ns["if_lop"]("insar_u", "InSAR: tốc độ gần thẳng đứng 2019–2023", "InSAR: near-vertical rate 2019–2023", "InSAR: почти вертикальная скорость 2019–2023", nam),
       ns["if_lop"]("insar_cum", "InSAR: cụm hành vi biến dạng", "InSAR: deformation clusters", "InSAR: кластеры деформации", nam, "lop",
                    dict(ten_lop={str(i): f"cụm {i}, xếp theo tốc độ (1 thấp nhất)" for i in range(1, 7)}, bang_mau={str(i + 1): c for i, c in enumerate(ns["IF_MAU_CUM"])}))]
man = json.load(open(OUT / "manifest.json")); n0 = len(man["layers"])
man = ns["if_manifest"](man, lop, dict(pc16="inform/pc16_{sp}.tif", duong_dan="inform/inform128_{sp}.tif", ti_le=pj["ti_le"], o_luoi_m=ns["IF_RES"], lop_u="insar_u",
      sp=[dict(id="des91", ten="DES 91", tu="2019-07-17", den="2023-06-26"), dict(id="asc55", ten="ASC 55", tu="2019-06-09", den="2023-05-31")]))
assert len(ns["if_manifest"](json.loads(json.dumps(man)), lop, man["inform"])["layers"]) == n0 + 2      # chạy lại không nhân đôi lớp
json.dump(man, open(OUT / "manifest337.json", "w"), ensure_ascii=False); print("xong 3.37:", cl)
