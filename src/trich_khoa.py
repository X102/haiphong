# Trích mọi câu tiếng Việt cần dịch: chữ tĩnh trong <body>, thuộc tính title/placeholder, và đối số chuỗi của T()/msg()/vgTrang()/confirm()
import re, json, html as H
VI_ = re.compile(r"[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]", re.I)
KT = re.compile(r"^(?:[?@!~=|/:.#\\w-]*[=/:.|@][?@!~=|/:.#\\w -]*|English|Backspace|Enter|Esc|Shift|GeoJSON|OpenStreetMap|Overpass ?|km|building|x|no clipboard|CTX |python -m http\\.server|vd \\(B11 - B12\\) / \\(B11 \\+ B12\\)|⠿ OpenStreetMap)$")
class _VI:                                   # có dấu tiếng Việt, hoặc chữ thường không dấu không phải chuỗi kỹ thuật
    def search(self, k): return VI_.search(k) or (re.search(r"[a-z]{2,}", k) and not KT.match(k.strip()) and not k.startswith("?lang"))
VI = _VI()
t = open("tpl.html", encoding="utf-8").read()
body = t[t.index("<body>"):t.index('<script id="core">')]
# bỏ các khối data-i18n-html (dịch nguyên khối, xử lý riêng)
khoi = {}
for m in re.finditer(r'<(\w+)([^>]*?)data-i18n-html="(\w+)"([^>]*)>', body):
    tag, k = m.group(1), m.group(3)
    depth, i = 1, m.end()
    while depth:
        a = re.compile(rf"<{tag}\b|</{tag}>").search(body, i)
        depth += 1 if a.group(0).startswith(f"<{tag}") and not a.group(0).startswith("</") else -1
        i = a.end()
    khoi[k] = body[m.end():a.start()]
body2 = body
for k, v in khoi.items(): body2 = body2.replace(v, "")
static = []
for x in re.findall(r">([^<>]+)<", body2):
    k = re.sub(r"\s+", " ", H.unescape(x)).strip()
    if k and VI.search(k): static.append(k)
attrs = [H.unescape(a) for a in re.findall(r'(?:title|placeholder)="([^"]+)"', body2) if VI.search(a)]
src = t[t.index('<script id="ui">'):] + open("vung_ui.js", encoding="utf-8").read() + open("v21_ui.js", encoding="utf-8").read() + open("osm_ui.js", encoding="utf-8").read() + open("v22_ui.js", encoding="utf-8").read() + open("v23_ui.js", encoding="utf-8").read() + open("v24_ui.js", encoding="utf-8").read() + open("v25_ui.js", encoding="utf-8").read() + open("v26_ui.js", encoding="utf-8").read() + open("ai_ui.js", encoding="utf-8").read() + "".join(open(f, encoding="utf-8").read() for f in ("v27_ui.js", "tk_ui.js", "pl_ui.js", "bc_ui.js", "v28_ui.js", "xh_ui.js", "xb_ui.js", "v29_ui.js", "v30_ui.js", "pwa_ui.js", "xh_core.js", "s2o_core.js", "v31_ui.js", "v32_ui.js", "v33_ui.js", "v34_ui.js", "v35_ui.js", "v36_ui.js", "v37_ui.js", "v39_ui.js", "v310_ui.js", "v3101_ui.js", "v311_ui.js", "v313_ui.js", "v314_ui.js", "v315_ui.js", "v316_ui.js", "v317_ui.js", "v318_ui.js", "hq_core.js", "v319_ui.js", "v3191_ui.js", "v320_ui.js", "gs_core.js", "v321_ui.js", "v3211_ui.js", "v3213_ui.js", "dsas_core.js", "v322_ui.js", "vbd_core.js", "v323_ui.js", "v324_ui.js", "v325_ui.js", "v326_ui.js", "anh2bd_core.js", "v327_ui.js", "mh_core.js", "v328_ui.js", "v329_ui.js", "v330_ui.js", "cd_core.js", "v331_ui.js", "dg_core.js", "v332_ui.js", "v333_ui.js", "nh_core.js", "v334_ui.js", "v335_ui.js", "giai_nen.js", "v3361_ui.js", "v337_ui.js")) + open("wayback_core.js", encoding="utf-8").read()
dyn = []
for m in re.finditer(r'\b(?:T|msg|vgTrang|confirm|Error)\(\s*(["\'])((?:\\.|(?!\1).)*)\1', src):
    k = m.group(2).replace('\\"', '"').replace("\\'", "'")
    if VI.search(k): dyn.append(k)
# bản 2.8: các bảng chữ dạng mảng
for name, mau in [("XH_TEN", r'"([^"]+)"'), ("XH_XEM", r'\["\w+", "([^"]+)"\]'), ("CD_XEM", r'\["\w+", "([^"]+)"\]'),
                  ("XB_KHO", r'\[[\d.]+, [\d.]+, "([^"]+)"\]'), ("V28_KEO", r'\["\w+", "[^"]+", "([^"]+)"\]')]:
    m = re.search(name + r" = (\[.*?\]|\{.*?\});\n", src, re.S)
    dyn += [v for v in re.findall(mau, m.group(1)) if VI.search(v)]
# giá trị của các bảng chữ
for name in ["GOI_Y", "LINK_LBL", "S2_PRE_TEN", "PV_GIAI", "HL_GIAI", "LS_PRE_TEN", "S2O_SCL"]:
    m = re.search(name + r" = \{(.*?)\};", src, re.S)
    dyn += [v for v in re.findall(r':\s*"([^"]+)"', m.group(1)) if VI.search(v)]
dyn += [v for f in ("v21_ui.js", "osm_ui.js", "v30_ui.js", "v31_ui.js", "v32_ui.js") for v in re.findall(r'ten: "([^"]+)"', open(f, encoding="utf-8").read()) if VI.search(v)]
m = re.search(r"var LS_NGUON = \{(.*?)\};", src, re.S); dyn += [v for v in re.findall(r'\["([^"]+)", "#', m.group(1)) if VI.search(v)]
dyn += ["Landsat 1987-2026"]
dyn += ["thực vật", "nước", "xây dựng", "đất trống", "thấp", "vừa", "cao", "tự động", "theo ranh giới đã sửa", "theo ranh giới",
        "đã thêm xã {x}", "đã bỏ xã {x}", "đặc trưng mẫu lấy tại chỗ ở từng năm; mảng đã xoá bị bỏ ở mọi năm. ● năm gốc. Nhấp một dòng để xem năm đó.",
        "điểm mẫu lấy đặc trưng ở năm {y}, áp cho mọi năm; mảng đã xoá cũng bị bỏ ở mọi năm. Nhấp một dòng để xem vùng của năm đó.",
        "chưa chọn xã nào trong danh sách (hoặc Ctrl + nhấp lên bản đồ để chọn xã)",
        "CTX TB 5 × 5 (10 băng)", "CTX ĐLC 5 × 5 (10 băng)", "CTX TB 15 × 15 (10 băng)", "CTX ĐLC 15 × 15 (10 băng)"]
# bản 2.6: tên loại thay đổi (CORE.LOAI_TD), lớp sơ bộ, tên nhà cung cấp AI
m = re.search(r"var LOAI_TD = \[(.*?)\];", t, re.S); dyn += re.findall(r'"([^"]+)"', m.group(1))
m = re.search(r"const CD_SOBO = \[(.*?)\];", src, re.S); dyn += re.findall(r'"([^"]+)"', m.group(1))
m = re.search(r"const AI_NCC = \{(.*?)\n\};", src, re.S); dyn += [v for v in re.findall(r'ten: "([^"]+)"', m.group(1)) if VI.search(v)]
dyn += ["đổi lớp", "thay đổi trong cùng lớp"]
# bản 2.7: chú giải chung, bốn lớp gộp, tên lớp của các bản đồ lớp phủ toàn cầu (ô HF_LULC_TG_cell.py ghi vào manifest)
for ten in ["CHUNG27", "BON_TEN"]:
    m = re.search(ten + r" = \{(.*?)\};", src, re.S); dyn += [v for v in re.findall(r'"([^"]+)"', m.group(1)) if VI.search(v)]
import os as _os
_tg = next((f for f in ("HF_LULC_TG_cell.py", "../colab/HF_LULC_TG_cell.py") if _os.path.exists(f)), None)
if _tg: dyn += re.findall(r'\(\s*"([^"]+)", "#[0-9a-f]{6}"', open(_tg, encoding="utf-8").read())
m = re.search(r"VG_NHOM = \[(.*?)\];", src, re.S)
dyn += [v for v in re.findall(r'"([^"]+)"\]', m.group(1)) if VI.search(v)]
out = []
for k in static + attrs + dyn:
    if k not in out: out.append(k)
json.dump({"keys": out, "html": khoi}, open("khoa_can_dich.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(static), "tĩnh,", len(attrs), "thuộc tính,", len(dyn), "động ->", len(out), "khoá duy nhất;", len(khoi), "khối html:", list(khoi))
