# ============ GEOPORTAL 3.37: EMBEDDING InFORM (InSAR) ĐỒNG BẰNG SÔNG HỒNG -> HUGGING FACE ============
# Các hàm thuần (thử được ngoài Colab). Notebook InFORM_Lab_v2.ipynb, mục 6, gọi các hàm này.
# Nguồn: InFORM global embeddings v1 (Tiwari, Shirzaei và cs. 2026, arXiv:2612.24040; huggingface.co/datasets/ashutoshgi/inform-global-embeddings_v1),
# giấy phép CC BY 4.0. Mỗi điểm đo InSAR có 128 chiều (float16), tính trên cửa sổ 4 năm cuối của từng quỹ đạo Sentinel-1.
#   inform/inform128_{sp}.tif  đủ 128 chiều, uint8: z = (e - tb) / dlc, u = round(z / 4 · 127) + 128 (1..255), 0 = trống; ô 128 × 128
#   inform/pc16_{sp}.tif       16 thành phần chính của z (chung cho mọi quỹ đạo): u = round(p / ti_le · 127) + 128; dùng để tìm nơi tương tự
#   inform/toc_*.tif           tốc độ mm/năm đọc gián tiếp từ embedding (uint8 theo keo_gian)
#   inform/cum.tif, rgb.tif    6 cụm hành vi, ảnh màu 3 thành phần chính
#   inform/inform_phep_chieu.json  tb, dlc, thành phần chính, tỉ lệ: đủ để giải ngược
import os, json, math, time
import numpy as np
IF_RES = 90.0                          # m trên Web Mercator, khoảng 84 m trên mặt đất ở vĩ độ 21
IF_KG = [-12.0, 12.0]                  # mm/năm: hai đầu thang màu tốc độ
IF_MAU_CUM = ["#7f1d1d", "#ea580c", "#facc15", "#94a3b8", "#3b82f6", "#1e3a8a"]
IF_TRICH = ("Tiwari A., Shirzaei M. et al. (2026) InFORM: InSAR Foundation Model for Observation and Risk Monitoring. arXiv:2612.24040. "
            "Dữ liệu: InFORM global embeddings v1 (CC BY 4.0)")


def if_3857(lon, lat):
    R = 6378137.0
    return R * np.radians(lon), R * np.log(np.tan(np.pi / 4 + np.radians(lat) / 2))


def if_luoi(lon, lat, res=IF_RES):
    """Lưới Web Mercator phủ mọi điểm, góc là bội số của res -> dict(x0, y1, w, h, res)."""
    x, y = if_3857(np.asarray(lon), np.asarray(lat))
    x0 = math.floor(x.min() / res) * res; y1 = math.ceil(y.max() / res) * res
    return dict(x0=x0, y1=y1, w=int(math.floor((x.max() - x0) / res)) + 1, h=int(math.floor((y1 - y.min()) / res)) + 1, res=res)


def if_o(lon, lat, g):
    """Số ô (hàng · w + cột) của từng điểm trên lưới g; điểm ngoài lưới -> -1."""
    x, y = if_3857(np.asarray(lon), np.asarray(lat))
    c = np.floor((x - g["x0"]) / g["res"]).astype(np.int64); r = np.floor((g["y1"] - y) / g["res"]).astype(np.int64)
    return np.where((c >= 0) & (c < g["w"]) & (r >= 0) & (r < g["h"]), r * g["w"] + c, -1)


def if_vi_tri(o, g):
    """Bản đồ nguồn: ô có điểm -> chính nó; ô trống kề (4 hướng) ô có điểm -> ô kề đó; còn lại -1. Chỉ lấp một vòng, để khe hở do
    làm tròn vị trí không thành lỗ, còn mặt nước và ruộng không có điểm vẫn trống."""
    n = g["w"] * g["h"]; co = np.zeros(n, bool); co[o[o >= 0]] = True
    src = np.where(co, np.arange(n), -1).reshape(g["h"], g["w"]); out = src.copy()
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        s = np.full_like(src, -1)
        s[max(0, dy):g["h"] + min(0, dy), max(0, dx):g["w"] + min(0, dx)] = src[max(0, -dy):g["h"] + min(0, -dy), max(0, -dx):g["w"] + min(0, -dx)]
        # chỉ lấp khi phía đối diện cũng có điểm (khe hở giữa hai điểm), không nới ra ngoài rìa
        t = np.full_like(src, -1)
        t[max(0, -dy):g["h"] + min(0, -dy), max(0, -dx):g["w"] + min(0, -dx)] = src[max(0, dy):g["h"] + min(0, dy), max(0, dx):g["w"] + min(0, dx)]
        m = (out < 0) & (s >= 0) & (t >= 0); out[m] = s[m]
    return out.ravel()


def if_tb_o(o, v, g, dem=None):
    """Trung bình của v trong từng ô (nan: không có điểm)."""
    n = g["w"] * g["h"]; k = o >= 0
    dem = np.bincount(o[k], minlength=n) if dem is None else dem
    with np.errstate(invalid="ignore", divide="ignore"):
        return np.bincount(o[k], weights=np.asarray(v, np.float64)[k], minlength=n) / dem


def if_byte(a, lo, hi):
    a = np.asarray(a, np.float64); b = np.clip(np.round(1 + (a - lo) / (hi - lo) * 254), 1, 255); b[~np.isfinite(a)] = 0
    return b.astype(np.uint8)


def if_byte_z(z, tl):
    b = np.clip(np.round(np.asarray(z, np.float64) / tl * 127) + 128, 1, 255); b[~np.isfinite(z)] = 0
    return b.astype(np.uint8)


def if_cog(a, g, out, overviews="AUTO", ov="AVERAGE", tmp="/tmp"):
    """Mảng uint8 (k, h, w) -> COG EPSG:3857, 0 = trống, ô 128 × 128 (nhiều kênh) hoặc 256 × 256."""
    import rasterio, rasterio.shutil as rsh
    from rasterio.transform import from_origin
    a = a[None] if a.ndim == 2 else a; bs = 128 if a.shape[0] > 3 else 256; t = f"{tmp}/_if_{os.getpid()}.tif"
    with rasterio.open(t, "w", driver="GTiff", width=g["w"], height=g["h"], count=a.shape[0], dtype="uint8", crs="EPSG:3857", nodata=0, tiled=True,
                       blockxsize=bs, blockysize=bs, interleave="pixel", BIGTIFF="IF_SAFER", transform=from_origin(g["x0"], g["y1"], g["res"], g["res"])) as d:
        for r in range(0, g["h"], 512):
            hh = min(512, g["h"] - r); d.write(a[:, r:r + hh], window=((r, r + hh), (0, g["w"])))
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    if os.path.exists(out): os.remove(out)
    tuy = dict(driver="COG", compress="DEFLATE", blocksize=bs, overviews=overviews, BIGTIFF="IF_SAFER")
    if overviews != "NONE": tuy["resampling"] = ov
    rsh.copy(t, out, **tuy); os.remove(t); return out


def if_phep_chieu(E, k=16, seed=0, n=300000):
    """E: danh sách mảng (n_i, d) của các quỹ đạo -> phép chuẩn hoá và k thành phần chính dùng chung."""
    rng = np.random.default_rng(seed); X = np.concatenate([e[rng.choice(len(e), min(len(e), n // len(E)), replace=False)].astype(np.float64) for e in E])
    tb = X.mean(0); dlc = X.std(0) + 1e-9; Z = (X - tb) / dlc; w, V = np.linalg.eigh(np.cov(Z.T)); i = np.argsort(w)[::-1][:k]; V = V[:, i].T
    V *= np.sign(V[np.arange(len(V)), np.abs(V).argmax(1)])[:, None]; P = Z @ V.T
    return dict(tb=tb.round(7).tolist(), dlc=dlc.round(7).tolist(), thanh_phan=V.round(7).tolist(), ti_le=np.percentile(np.abs(P), 99.9, axis=0).round(5).tolist(),
                lo=np.percentile(P, 2, axis=0).round(5).tolist(), hi=np.percentile(P, 98, axis=0).round(5).tolist(), phuong_sai=(w[i] / w.sum()).round(5).tolist(), so_mau=len(X))


def if_xuat_sp(sp, E, lon, lat, pj, thu_muc, tmp="/tmp"):
    """Một quỹ đạo: COG 128 chiều và COG 16 thành phần chính. Trả (lưới, vị trí nguồn, số đo chất lượng)."""
    g = if_luoi(lon, lat); o = if_o(lon, lat, g); n = g["w"] * g["h"]; dem = np.bincount(o[o >= 0], minlength=n); vt = if_vi_tri(o, g); co = vt >= 0
    tb, dlc, V, tl = (np.array(pj[k]) for k in ("tb", "dlc", "thanh_phan", "ti_le")); d = len(tb); idx = vt[co]
    A = np.zeros((d, n), np.uint8); P = np.zeros((len(V), n), np.float32)
    for b in range(d):
        z = ((if_tb_o(o, E[:, b], g, dem) - tb[b]) / dlc[b])[idx]; A[b, co] = if_byte_z(z, 4.0); P[:, co] += (V[:, b][:, None] * z).astype(np.float32)
    f128 = if_cog(A.reshape(d, g["h"], g["w"]), g, f"{thu_muc}/inform128_{sp}.tif", overviews="NONE", tmp=tmp)
    # chất lượng: mẫu ô, cos giữa z gốc (trung bình ô) và z giải từ uint8; tương quan của độ tương đồng tính bằng 16 và 128 chiều
    rng = np.random.default_rng(0); m = rng.choice(np.flatnonzero(dem > 0), min(3000, int((dem > 0).sum())), replace=False); vt_m = np.full(n, -1); vt_m[m] = np.arange(len(m)); k = np.flatnonzero((o >= 0) & (vt_m[np.maximum(o, 0)] >= 0))
    Z = np.zeros((len(m), d)); np.add.at(Z, vt_m[o[k]], E[k].astype(np.float64)); Z = (Z / dem[m][:, None] - tb) / dlc; U = (A[:, m].T.astype(np.float64) - 128) / 127 * 4
    c = lambda a, b: (a * b).sum(1) / np.linalg.norm(a, axis=1) / np.linalg.norm(b, axis=1); q16 = Z @ V.T; h = len(m) // 2
    cl = dict(cos_luong_tu_trung_vi=round(float(np.median(c(Z, U))), 5), tuong_quan_cos_16_va_128=round(float(np.corrcoef(c(Z[:h], Z[h:2 * h]), c(q16[:h], q16[h:2 * h]))[0, 1]), 4),
              diem=len(lon), o_co_diem=int((dem > 0).sum()), o_lap_khe=int(co.sum() - (dem > 0).sum())); del A
    B = np.zeros(P.shape, np.uint8)
    for b in range(len(V)): B[b, co] = if_byte_z(P[b, co], tl[b])
    f16 = if_cog(B.reshape(len(V), g["h"], g["w"]), g, f"{thu_muc}/pc16_{sp}.tif", tmp=tmp); cl["MB"] = [round(os.path.getsize(f) / 1e6, 1) for f in (f128, f16)]
    return g, o, dem, vt, P, cl


def if_lop(tep, ten, en, ru, nam, kieu="xam", them=None):
    """Mục manifest của một lớp; ca_ky: lớp tính chung cho cả thời kỳ (trang 3.37 hiện ở mọi năm)."""
    L = dict(id=tep, ten=ten, ten_en=en, ten_ru=ru, kieu=kieu, nhom="inform", duong_dan=f"inform/{tep}.tif", nam=nam, ca_ky=True, do_phan_giai_m=84,
             nguon="InFORM embeddings v1", giay_phep="CC BY 4.0", trich_dan=IF_TRICH)
    if kieu == "xam": L.update(bang_mau_lien_tuc="burd", keo_gian=IF_KG, don_vi="mm/năm")
    L.update(them or {}); return L


def if_manifest(man, lop, inform):
    """Thay các lớp nhóm inform, ghi mục inform; các mục khác giữ nguyên."""
    man["layers"] = [l for l in man.get("layers", []) if l.get("nhom") != "inform"] + lop
    man["inform"] = inform; man["cap_nhat"] = time.strftime("%Y-%m-%d %H:%M"); return man
