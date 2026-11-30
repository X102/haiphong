// Bản 3.20: vùng nghiên cứu vẽ ngay trên bản đồ: chữ nhật (kéo), đa giác (nhấp, Backspace, Enter, nhấp đúp, Esc), vòng tròn (hai lần nhấp),
// tự do (kéo, rút gọn đỉnh), khung nhìn; nhấp khi đang vẽ không lọt xuống bản đồ; lăn chuột phóng; diện tích đúng; vẽ xong là phạm vi ở
// mọi công cụ (Thay đổi, Lớp phủ, Phân loại, Tạo bộ điểm, S2 trực tuyến, Chọn vùng, Xuất bản đồ, Xếp tầng, Hồi quy); nút "Dùng vùng này cho";
// Chọn vùng: hộp đọc và mặt nạ theo vùng; nhập GeoJSON (gộp, tách), KML, KMZ, Shapefile ZIP (UTM 48N, nén và không nén, .prj) so với
// geopandas; dán WKT, hộp bao, toạ độ; trong/ngoài bộ dữ liệu; sửa đỉnh (Geoman), bán kính; xuất GeoJSON, KML; xoá; tiếng Nga.
const fs = require("fs"), {execSync} = require("child_process");
const {ok, xong} = require("./kiemtra"), {moTrang, loiJS} = require("./trang");
(async () => {
  const {w, $, E, sleep, until, errs, blobs, docBlob} = moTrang({geoman: true, truoc: w => { w.DecompressionStream = DecompressionStream; }});
  await until(() => E("MAN") && Object.keys(E("ST.diem")).length === 4, 8000, "manifest");
  E("VN.o.datTen = false");                                  // không gọi Nominatim trong bài thử
  E("map.setView([20.92, 106.61], 14, {animate: false})"); await sleep(30);
  const PE = E("typeof PointerEvent !== 'undefined'");
  const ev = (k, x, y, ex) => { const t = (PE ? {down: "pointerdown", move: "pointermove", up: "pointerup"} : {down: "mousedown", move: "mousemove", up: "mouseup"})[k];
    $("vnBat").dispatchEvent(new (PE ? w.PointerEvent : w.MouseEvent)(t, Object.assign({clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, pointerId: 1}, ex || {}))); };
  const nhap = (x, y) => { ev("down", x, y); ev("up", x, y); };
  const ll = (x, y) => E(`(() => { const q = map.containerPointToLatLng([${x}, ${y}]); return [q.lng, q.lat]; })()`);
  const vungDS = () => E("vnDS().map(g => ({id: g.id, hinh: g.hinh, ha: g.ha, ten: g.ten, bl: g.bl, n: vgMP(g.geom).reduce((s, pg) => s + pg[0].length - 1, 0)}))");
  const key = k => w.document.dispatchEvent(new w.KeyboardEvent("keydown", {key: k, bubbles: true, cancelable: true}));
  const gan = (a, b, tol) => Math.abs(a - b) <= tol * Math.abs(b);
  // tham chiếu độc lập: geopandas (phép chiếu trụ đẳng diện tích trên ellipsoid WGS 84), pyproj.Geod (khoảng cách trên ellipsoid)
  const cea = mp => +execSync(`python3 -c "import json,sys; from shapely.geometry import shape; import geopandas as gpd; print(gpd.GeoSeries([shape(json.loads(sys.argv[1]))], crs=4326).to_crs('+proj=cea +datum=WGS84').area.iloc[0] / 1e4)" '${JSON.stringify({type: "MultiPolygon", coordinates: mp})}'`).toString();
  const geod = (p, q) => +execSync(`python3 -c "from pyproj import Geod; print(Geod(ellps='WGS84').inv(${p[0]}, ${p[1]}, ${q[0]}, ${q[1]})[2])"`).toString();
  const hinhCua = id => E(`vgMP(ST.vgop["${id}"].geom)`);

  // ---------- 1. giao diện
  ok(!!$("vnCtl") && !!$("bVNC") && !!$("bVeVung") && w.document.querySelectorAll("#vnBay [data-bay]:not([data-bay=hc])").length === 7, "nút bút trên bản đồ (7 kiểu; bản 3.21 thêm hành chính tại điểm), nút Vùng nghiên cứu trên thanh công cụ, nút trong mục Hành chính");
  $("bVNC").click(); await sleep(20);
  ok(!$("vnP").hidden && /Chưa có vùng nghiên cứu/.test($("vnCT").textContent), "mở bảng Vùng nghiên cứu, chưa có vùng");

  // ---------- 2. đa giác: nhấp từng đỉnh, Backspace, Enter; nhấp không lọt xuống bản đồ; số đo khi vẽ
  let mapClick = 0; E("map.on('click', () => { window.__mc = (window.__mc || 0) + 1; })");
  $("vnCtl").click(); w.document.querySelector('#vnBay [data-bay="dg"]').click(); await sleep(10);
  ok(!$("vnBat").hidden && E("VN.mode") === "dg" && !$("vnHD").hidden && /Đa giác/.test($("vnHD").textContent), "bật vẽ đa giác: lớp bắt chuột phủ bản đồ, dòng hướng dẫn");
  const P1 = [[200, 150], [600, 160], [650, 500], [250, 520], [400, 300]];
  P1.forEach(([x, y]) => nhap(x, y));
  key("Backspace"); await sleep(10);
  ok(E("VN.pts.length") === 4, "Backspace bỏ đỉnh vừa đặt (còn 4)");
  ev("move", 300, 400); await sleep(5);
  ok(/4 đỉnh · .*(ha|km²) · chu vi/.test($("vnHD").textContent), "số đo khi vẽ: " + $("vnHD").textContent.replace(/\s+/g, " ").slice(-60));
  $("vnBat").dispatchEvent(new w.MouseEvent("click", {clientX: 300, clientY: 300, bubbles: true}));
  ok(!E("window.__mc"), "nhấp khi đang vẽ không lọt xuống bản đồ (tra cứu điểm, thêm điểm)");
  const nDiem0 = Object.keys(E("ST.diem")).length;
  key("Enter"); await sleep(30);
  let V = vungDS();
  const ring1 = P1.slice(0, 4).map(([x, y]) => ll(x, y)), haKy = cea([[ring1.concat([ring1[0]])]]);
  ok(V.length === 1 && V[0].hinh === "dg" && V[0].n === 4 && gan(V[0].ha, haKy, 1e-6) && $("vnBat").hidden && E("VN.mode") === null, `Enter khép đa giác 4 đỉnh: ${V[0] && V[0].ha.toFixed(4)} ha = geopandas (CEA, WGS 84) ${haKy.toFixed(4)} ha`);
  ok(Object.keys(E("ST.diem")).length === nDiem0, "vẽ không tạo điểm mẫu");
  const id1 = V[0].id;

  // ---------- 3. vẽ xong là phạm vi ở mọi công cụ
  const v1 = "gop:" + id1;
  const pv = ["cdPV", "tkPV", "plPV", "boPV", "vgPV"].map(k => [k, $(k) && $(k).value]);
  ok(pv.every(([, v]) => v === v1) && E("XB.pham") === v1 && E("TG.o.vung") === v1 && E("HQ.o.vung") === v1, "vẽ xong: phạm vi của Thay đổi, Lớp phủ, Phân loại, Tạo bộ điểm, Chọn vùng, Xuất bản đồ, Xếp tầng, Hồi quy = vùng: " + JSON.stringify(pv));
  const nhan = E(`[...$("cdPV").options].find(o => o.value === "${v1}").textContent`);
  ok(/^vùng nghiên cứu: Vùng 1$/.test(nhan), "nhãn trong ô phạm vi: " + nhan);
  ok(E(`xbPhamDS().find(q => q[0] === "${v1}")[1]`) === "vùng nghiên cứu: Vùng 1" && E(`tgVungDS().some(q => q[0] === "${v1}")`), "Xuất bản đồ, Xếp tầng liệt kê vùng với nhãn vùng nghiên cứu");
  ok(!E(`[...$("xgChon").options].some(o => o.value === "${id1}")`), "vùng vẽ không lẫn vào danh sách sửa vùng gộp xã");
  ok(E("VN.lop.getLayers().length") >= 1 && /Diện tích .* chu vi .* 4 đỉnh/.test($("vnCT").textContent), "vùng hiện trên bản đồ; chi tiết: diện tích, chu vi, số đỉnh");

  // ---------- 4. chữ nhật bằng kéo, vòng tròn bằng hai lần nhấp, nhấp đúp kết thúc đa giác, Esc huỷ
  w.document.querySelector('#vnCC [data-ve="hcn"]').click();
  ev("down", 120, 100); ev("move", 200, 160); ev("move", 520, 400); ev("up", 520, 400); await sleep(20);
  V = vungDS(); let R = V[V.length - 1];
  const a = ll(120, 100), b = ll(520, 400), wM = E(`map.distance([${a[1]}, ${a[0]}], [${a[1]}, ${b[0]}])`), hM = E(`map.distance([${a[1]}, ${a[0]}], [${b[1]}, ${a[0]}])`);
  ok(V.length === 2 && R.hinh === "hcn" && R.n === 4 && gan(R.ha, wM * hM / 1e4, 0.005) && gan(R.ha, cea(hinhCua(R.id)), 1e-6) && Math.abs(R.bl[0] - a[0]) < 1e-9 && Math.abs(R.bl[3] - a[1]) < 1e-9,
     `chữ nhật kéo từ góc tới góc: ${R.ha.toFixed(2)} ha = geopandas; rộng × cao trên mặt cầu ${(wM * hM / 1e4).toFixed(2)} ha`);
  w.document.querySelector('#vnCC [data-ve="tron"]').click();
  nhap(450, 350); ev("move", 560, 350); await sleep(5);
  ok(/bán kính/.test($("vnHD").textContent), "vòng tròn: số đo bán kính khi rê chuột");
  nhap(560, 350); await sleep(20);
  V = vungDS(); R = V[V.length - 1]; const g3 = E("vnG()"), rM = geod(ll(450, 350), ll(560, 350));
  ok(R.hinh === "tron" && Math.abs(g3.r - rM) <= 0.5 && gan(R.ha, Math.PI * g3.r * g3.r / 1e4, 2e-4) && gan(R.ha, cea(hinhCua(R.id)), 1e-6), `vòng tròn tâm + mép: r = ${g3.r} m (pyproj ${rM.toFixed(2)} m), ${R.ha.toFixed(3)} ha = πr² ${(Math.PI * g3.r * g3.r / 1e4).toFixed(3)} ha`);
  w.document.querySelector('#vnCC [data-ve="dg"]').click();
  nhap(100, 100); nhap(300, 120); nhap(250, 300); nhap(250, 300); await sleep(20);
  V = vungDS(); R = V[V.length - 1];
  ok(V.length === 4 && R.hinh === "dg" && R.n === 3, "nhấp đúp kết thúc đa giác (đỉnh cuối không bị nhân đôi): " + R.n + " đỉnh");
  w.document.querySelector('#vnCC [data-ve="dg"]').click(); nhap(100, 100); nhap(300, 120); key("Escape"); await sleep(10);
  ok(vungDS().length === 4 && E("VN.mode") === null && $("vnBat").hidden, "Esc huỷ, không tạo vùng");
  w.document.querySelector('#vnCC [data-ve="dg"]').click(); nhap(100, 100); nhap(300, 120); nhap(250, 300); nhap(103, 102); await sleep(20);
  ok(vungDS().length === 5 && vungDS()[4].n === 3, "nhấp lại đỉnh đầu là khép vùng");
  const z0 = E("map.getZoom()"); w.document.querySelector('#vnCC [data-ve="dg"]').click();
  $("vnBat").dispatchEvent(new w.WheelEvent("wheel", {deltaY: -100, clientX: 450, clientY: 350, bubbles: true, cancelable: true})); await sleep(20);
  ok(E("map.getZoom()") === z0 + 1, "lăn chuột khi đang vẽ: phóng bản đồ");
  key("Escape"); E(`map.setView([20.92, 106.61], 14, {animate: false})`); await sleep(20);

  // ---------- 5. tự do: kéo theo vòng, rút gọn đỉnh
  w.document.querySelector('#vnCC [data-ve="tudo"]').click();
  const N = 240, tam = [450, 350], rr = 150; ev("down", tam[0] + rr, tam[1]);
  for (let k = 1; k <= N; k++) { const t = 2 * Math.PI * k / N; ev("move", tam[0] + rr * Math.cos(t) + (k % 2 ? 0.4 : -0.4), tam[1] + rr * Math.sin(t)); }
  ev("up", tam[0] + rr, tam[1]); await sleep(20);
  V = vungDS(); R = V[V.length - 1]; const rT = geod(ll(450, 350), ll(600, 350));
  ok(R.hinh === "tudo" && R.n >= 20 && R.n < 150 && gan(R.ha, Math.PI * rT * rT / 1e4, 0.03), `tự do: ${R.n} đỉnh sau rút gọn (từ ${N} lần rê), ${R.ha.toFixed(1)} ha ≈ πr² ${(Math.PI * rT * rT / 1e4).toFixed(1)}`);
  w.document.querySelector('#vnCC [data-ve="khung"]').click(); await sleep(20);
  V = vungDS(); R = V[V.length - 1]; const bb = E("[map.getBounds().getWest(), map.getBounds().getSouth(), map.getBounds().getEast(), map.getBounds().getNorth()]");
  ok(R.hinh === "khung" && R.bl.every((v, i) => Math.abs(v - bb[i]) < 1e-9), "khung nhìn thành vùng");

  // ---------- 6. "Dùng vùng này cho": mở từng công cụ với vùng
  E(`VN.id = "${id1}"; vnVe(); vnVeDS(); vnVeCT()`); await sleep(20);
  await E(`vnDung("hq")`); await sleep(30);
  ok(!$("hqP").hidden && $("hqVung").value === v1, "Hồi quy chỉ số: mở với phạm vi là vùng");
  const tgV = E(`tgVung("${v1}")`);
  ok(tgV.mp && tgV.mp.length === 1 && tgV.ten === "Vùng 1", "Hồi quy, Xếp tầng đọc đúng hình vùng (tgVung)");
  E(`hqMo(false)`);
  await E(`vnDung("bo")`); await sleep(50);
  const BP = E(`(() => { const P = boPhamVi(); const c = CORE.toUTM(${(ring1[0][0] + ring1[2][0]) / 2}, ${(ring1[0][1] + ring1[2][1]) / 2}), o = CORE.toUTM(106.40, 20.90); return {ten: P.ten, n: P.parts.length, trong: P.trong(c[0], c[1]), ngoai: P.trong(o[0], o[1])}; })()`);
  ok($("dlgBo").open && $("boPV").value === v1 && BP.ten === "Vùng 1" && BP.trong && !BP.ngoai, "Tạo bộ điểm: phạm vi là vùng; điểm trong vùng nhận, ngoài vùng loại " + JSON.stringify(BP));
  E(`$("dlgBo").close()`);
  await E(`vnDung("s2o")`); await sleep(30);
  const S2P = E(`s2oPhamVi($("s2oPV").value)`);
  ok(!$("s2oP").hidden && $("s2oPV").value === v1 && S2P.kieu === "gop" && S2P.mp.length === 1, "S2 trực tuyến: phạm vi là vùng (dùng cho vùng ngoài bộ dữ liệu)");
  E(`s2oMo(false)`);
  for (const [c, s] of [["cd", "cdPV"], ["pl", "plPV"], ["tk", "tkPV"]]) { await E(`vnDung("${c}")`); await sleep(30); }
  const PVs = E(`["cdPV", "plPV", "tkPV"].map(k => $(k).value)`), P27 = E(`v27PhamVi("${v1}")`);
  ok(PVs.every(v => v === v1) && P27.mp && P27.ten === "Vùng 1", "Thay đổi, Phân loại, Lớp phủ: phạm vi là vùng; v27PhamVi trả hình vùng");
  E(`cdMo(false); plMo(false); tkMo(false)`);
  await E(`vnDung("xb")`); await sleep(50);
  const XP = E(`xbPhamVi("${v1}")`);
  ok(E("XB.pham") === v1 && XP && XP.mp && XP.ten === "Vùng 1", "Xuất bản đồ: khung theo vùng");
  E(`$("dlgXB") && $("dlgXB").close && $("dlgXB").close()`);

  // ---------- 7. Chọn vùng: hộp đọc dữ liệu và mặt nạ theo vùng
  await E(`vnDung("vung")`); await sleep(50);
  const CV = E(`(() => { const bb = vgBB(), G = xgPV("${id1}"), g = {bb: G.bb.slice(), w: 200, h: 200};
    g.res = (g.bb[2] - g.bb[0]) / 200; g.bb[3] = g.bb[1] + 200 * (g.bb[2] - g.bb[0]) / 200; g.x0 = g.bb[0]; g.y1 = g.bb[3];
    return {bb, gb: G.bb, pv: $("vgPV").value, giai: $("vgPVGiai").textContent, mo: VG.mode}; })()`);
  ok(CV.mo && CV.pv === v1 && CV.gb.every((v, i) => Math.abs(v - CV.bb[i]) <= 51) && /trong vùng chọn/.test(CV.giai), "Chọn vùng: phạm vi là vùng, hộp đọc dữ liệu = hộp vùng, câu giải thích: " + CV.giai);
  const MK = E(`(() => { const D = {g: null}; const G = xgPV("${id1}"); const b = G.bb, n = 300, res = Math.max(b[2] - b[0], b[3] - b[1]) / n;
    const g = {bb: [b[0], b[3] - n * res, b[0] + n * res, b[3]], w: n, h: n, res: res, x0: b[0], y1: b[3], crs: "EPSG:3857"};
    let m; try { m = vgPhamGop(g, "${v1}"); } catch (e) { return {loi: e.message}; }
    let k = 0; for (let i = 0; i < m.length; i++) if (m[i]) k++;
    return {k, n: m.length, res}; })()`);
  ok(!MK.loi && MK.k > 0 && MK.k < MK.n, "mặt nạ Chọn vùng theo vùng trên lưới: " + JSON.stringify(MK));
  E(`vgBat(false)`);

  // ---------- 8. trong / ngoài bộ dữ liệu
  await E(`vnVeCT()`); await sleep(50);
  ok(/nằm trong bộ dữ liệu sẵn có/.test($("vnPhuTT").textContent) && !$("vnCT").querySelector("button.can"), "vùng trong bộ dữ liệu: mọi công cụ dùng được");
  const gx = E(`vnTao([[[[47.55, 43.80], [47.90, 43.80], [47.90, 44.05], [47.55, 44.05], [47.55, 43.80]]]], "hcn", "Терек").id`);
  await sleep(10); await E(`vnVeCT()`); await sleep(50);
  ok(/ngoài bộ dữ liệu sẵn có/.test($("vnPhuTT").textContent) && $("vnCT").querySelectorAll("button.can").length === 0 && /mọi công cụ dùng nguồn trực tuyến/.test($("vnPhuTT").textContent) && !!$("vnCT").querySelector('[data-dung="gs"]') && /Tạo ảnh S2 trực tuyến/.test($("vnPhuTT").textContent),
     "vùng ngoài bộ dữ liệu (Dagestan): báo mọi công cụ dùng nguồn trực tuyến (bản 3.24: không còn công cụ bị làm mờ), có Giám sát, có nút S2 trực tuyến");
  const haX = E(`vnG().ha`);
  ok(gan(haX, cea([[[[47.55, 43.80], [47.90, 43.80], [47.90, 44.05], [47.55, 44.05], [47.55, 43.80]]]]), 1e-6) && haX > 70000 && haX < 80000, "diện tích vùng 0.35° × 0.25° ở vĩ độ 44: " + haX.toFixed(0) + " ha");

  // ---------- 9. nhập tệp: GeoJSON (gộp / tách), KML, KMZ, Shapefile ZIP UTM (không nén / nén), dán WKT, hộp, toạ độ
  fs.mkdirSync("/tmp/fx/vn", {recursive: true});
  execSync(`python3 - <<'PY'
import geopandas as gpd, json, zipfile, os
from shapely.geometry import Polygon, box
os.chdir('/tmp/fx/vn')
g = gpd.GeoDataFrame({'name': ['Khu A', 'Khu Б'], 'ma': [1, 2]}, geometry=[Polygon([(106.60, 20.90), (106.62, 20.90), (106.62, 20.92), (106.60, 20.92)]),
     Polygon([(106.63, 20.90), (106.65, 20.90), (106.64, 20.93)], [[(106.638, 20.905), (106.642, 20.905), (106.640, 20.91)]])], crs=4326)
g.to_file('hai.geojson', driver='GeoJSON')
u = g.to_crs(32648); u.to_file('hai_utm.shp', encoding='utf-8')
for nen, ten in [(zipfile.ZIP_STORED, 'hai_utm_stored.zip'), (zipfile.ZIP_DEFLATED, 'hai_utm_deflate.zip')]:
    with zipfile.ZipFile(ten, 'w', nen) as z:
        for e in ['shp', 'shx', 'dbf', 'prj', 'cpg']:
            if os.path.exists('hai_utm.' + e): z.write('hai_utm.' + e, 'thu_muc/hai_utm.' + e)
ea = g.to_crs('+proj=cea +datum=WGS84').area.values / 1e4
json.dump({'tong': float(ea.sum()), 'A': float(ea[0]), 'B': float(ea[1])}, open('dap_an.json', 'w'))
kml = '<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><Placemark><name>Vùng KML</name><Polygon><outerBoundaryIs><LinearRing><coordinates>106.60,20.94,0 106.61,20.94,0 106.61,20.95,0 106.60,20.95,0 106.60,20.94,0</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>'
open('mot.kml', 'w').write(kml)
with zipfile.ZipFile('mot.kmz', 'w', zipfile.ZIP_DEFLATED) as z: z.writestr('doc.kml', kml)
PY`);
  const DA = JSON.parse(fs.readFileSync("/tmp/fx/vn/dap_an.json", "utf8"));
  const tep = (f, kieu) => new w.File([fs.readFileSync("/tmp/fx/vn/" + f)], f, {type: kieu || "application/octet-stream"});
  let n0 = vungDS().length;
  await E("vnNhapTep")([tep("hai.geojson", "application/geo+json")]); await sleep(30);
  V = vungDS(); R = V[V.length - 1];
  ok(V.length === n0 + 1 && R.ten === "hai" && R.hinh === "tep" && gan(R.ha, DA.tong, 1e-5), `GeoJSON 2 đa giác (một có lỗ) gộp thành một vùng: ${R.ha.toFixed(2)} ha, geopandas ${DA.tong.toFixed(2)} ha`);
  E("VN.o.tach = true"); n0 = vungDS().length;
  await E("vnNhapTep")([tep("hai.geojson")]); await sleep(30);
  V = vungDS(); const tA = V.find(q => q.ten === "Khu A"), tB = V.find(q => q.ten === "Khu Б");
  ok(V.length === n0 + 2 && tA && tB && gan(tA.ha, DA.A, 1e-5) && gan(tB.ha, DA.B, 1e-5), `tách: mỗi đa giác một vùng, tên theo thuộc tính (Khu A ${tA && tA.ha.toFixed(2)}, Khu Б ${tB && tB.ha.toFixed(2)} ha; lỗ được trừ)`);
  E("VN.o.tach = false");
  for (const f of ["hai_utm_stored.zip", "hai_utm_deflate.zip"]) {
    n0 = vungDS().length; await E("vnNhapTep")([tep(f, "application/zip")]); await sleep(30);
    V = vungDS(); R = V[V.length - 1];
    ok(V.length === n0 + 1 && gan(R.ha, DA.tong, 2e-4) && Math.abs(R.bl[0] - 106.60) < 1e-6 && Math.abs(R.bl[3] - 20.93) < 1e-6,
       `Shapefile ZIP UTM 48N (${/stored/.test(f) ? "không nén" : "nén deflate"}) chiếu về WGS 84 theo .prj: ${R.ha.toFixed(2)} ha, hộp ${R.bl.map(v => v.toFixed(4)).join(", ")}`);
  }
  E("VN.o.tach = true"); n0 = vungDS().length; await E("vnNhapTep")([tep("hai_utm_stored.zip")]); await sleep(30); E("VN.o.tach = false");
  V = vungDS();
  ok(V.length === n0 + 2 && V.some(q => q.ten === "Khu A") && V.filter(q => q.ten === "Khu Б").length === 2, "Shapefile tách: tên lấy từ cột name trong .dbf (UTF-8 theo .cpg)");
  for (const f of ["mot.kml", "mot.kmz"]) {
    n0 = vungDS().length; await E("vnNhapTep")([tep(f)]); await sleep(30); V = vungDS(); R = V[V.length - 1];
    ok(V.length === n0 + 1 && R.ten === "Vùng KML" && Math.abs(R.bl[1] - 20.94) < 1e-9, `${f}: tên theo Placemark, toạ độ đúng`);
  }
  n0 = vungDS().length; await E("vnNhapTep")([new w.File(["không phải tệp"], "x.zip")]); await sleep(30);
  ok(vungDS().length === n0 && /không đọc được x\.zip: không phải tệp ZIP/.test($("msgs").textContent), "tệp hỏng: báo lỗi, không tạo vùng");
  $("vnChu").value = "POLYGON ((106.60 20.96, 106.61 20.96, 106.605 20.97, 106.60 20.96))"; $("vnChuB").click(); await sleep(20);
  R = vungDS().slice(-1)[0]; ok(R.hinh === "chu" && R.n === 3, "dán WKT POLYGON");
  $("vnChu").value = "106.6 20.9 106.7 20.95"; $("vnChuB").click(); await sleep(20);
  R = vungDS().slice(-1)[0]; ok(R.hinh === "hcn" && JSON.stringify(R.bl) === JSON.stringify([106.6, 20.9, 106.7, 20.95]), "dán hộp bao Tây Nam Đông Bắc");
  $("vnChu").value = "20.90, 106.60\n20.90, 106.62\n20.92, 106.61"; $("vnChuB").click(); await sleep(20);
  R = vungDS().slice(-1)[0]; ok(R.n === 3 && Math.abs(R.bl[0] - 106.60) < 1e-9 && Math.abs(R.bl[3] - 20.92) < 1e-9, "dán toạ độ vĩ độ, kinh độ (như sao chép từ Google Maps)");
  $("vnChu").value = "1 2 3"; $("vnChuB").click(); await sleep(20);
  ok(/không hiểu toạ độ/.test($("msgs").textContent), "toạ độ sai: báo lỗi");

  // ---------- 10. bán kính, sửa đỉnh (Geoman), đổi tên, màu
  const idT = vungDS().find(q => q.hinh === "tron").id; E(`VN.id = "${idT}"; vnVeCT()`); await sleep(30);
  $("vnR").value = "300"; $("vnR").dispatchEvent(new w.Event("change", {bubbles: true})); await sleep(20);
  ok(gan(E(`ST.vgop["${idT}"].ha`), Math.PI * 300 * 300 / 1e4, 2e-4) && E(`ST.vgop["${idT}"].r`) === 300, "đổi bán kính vòng tròn: 300 m → " + E(`ST.vgop["${idT}"].ha`).toFixed(3) + " ha");
  E(`VN.id = "${id1}"; vnVeCT()`); await sleep(30);
  E(`vnSua("${id1}")`); await sleep(20);
  ok(E("!!VN.sua && VN.sua.lay.pm.enabled()"), "sửa đỉnh bằng Geoman");
  E(`(() => { const L0 = VN.sua.lay.getLatLngs()[0]; L0.push(L.latLng(L0[0].lat - 0.003, (L0[0].lng + L0[L0.length - 1].lng) / 2)); VN.sua.lay.setLatLngs([L0]); })()`);
  w.document.querySelector('#vnCT [data-c="luu"]').click(); await sleep(20);
  ok(!E("VN.sua") && E(`vgMP(ST.vgop["${id1}"].geom)[0][0].length - 1`) === 5 && E(`ST.vgop["${id1}"].ha`) !== V[0].ha, "lưu sửa: vùng có 5 đỉnh, diện tích tính lại");
  $("vnTen").value = "Khu nghiên cứu Терек"; $("vnTen").dispatchEvent(new w.Event("change", {bubbles: true})); await sleep(10);
  ok(E(`ST.vgop["${id1}"].ten`) === "Khu nghiên cứu Терек" && E(`[...$("cdPV").options].find(o => o.value === "${v1}").textContent`) === "vùng nghiên cứu: Khu nghiên cứu Терек", "đổi tên: ô phạm vi cập nhật");

  // ---------- 11. xuất GeoJSON, KML; đặt làm phạm vi; xoá
  let nb = blobs.length; w.document.querySelector('#vnCT [data-c="geo"]').click(); await sleep(20);
  const GJ = JSON.parse(await docBlob(blobs[nb]));
  ok(GJ.features.length === 1 && GJ.features[0].properties.ten === "Khu nghiên cứu Терек" && GJ.features[0].geometry.type === "MultiPolygon" && Math.abs(GJ.features[0].properties.dien_tich_ha - E(`ST.vgop["${id1}"].ha`)) < 1e-3, "xuất GeoJSON vùng đang chọn");
  nb = blobs.length; $("vnKMLAll").click(); await sleep(20);
  const K = await docBlob(blobs[nb]);
  ok((K.match(/<Placemark>/g) || []).length === vungDS().length && /<innerBoundaryIs>/.test(K) && /Khu nghiên cứu Терек/.test(K), "xuất KML mọi vùng (có lỗ)");
  E(`vnDatPV("${gx}")`); await sleep(20);
  ok(["cdPV", "boPV", "vgPV"].every(k => $(k).value === "gop:" + gx) && E("HQ.o.vung") === "gop:" + gx && /đã đặt Терек làm phạm vi/.test($("msgs").textContent), "nút Đặt làm phạm vi ở mọi công cụ");
  const nTr = vungDS().length; E(`vnXoa("${gx}")`); await sleep(20);
  ok(vungDS().length === nTr - 1 && !E(`[...$("cdPV").options].some(o => o.value === "gop:${gx}")`) && !E(`[...$("vgPV").options].some(o => o.value === "gop:${gx}")`), "xoá vùng: biến khỏi mọi ô phạm vi");

  // ---------- 12. tắt tự đặt phạm vi; tiếng Nga
  E("VN.o.tuDat = false"); const cu = $("cdPV").value;
  w.document.querySelector('#vnCC [data-ve="hcn"]').click(); ev("down", 300, 300); ev("move", 400, 400); ev("up", 400, 400); await sleep(20);
  ok($("cdPV").value === cu, "bỏ chọn 'vẽ xong thì đặt làm phạm vi': phạm vi các công cụ giữ nguyên");
  E(`setLang("ru")`); await sleep(50);
  const ru = E(`[...$("cdPV").options].find(o => o.value === "${v1}").textContent`);
  ok(/^область исследования: Khu nghiên cứu Терек$/.test(ru) && /Область исследования/.test($("vnP").querySelector('[data-t="tieu"]').textContent) && /Полигон/.test($("vnCC").textContent) && E(`$("vnCtl").title`) === "Нарисовать область исследования на карте",
     "tiếng Nga: " + ru + " · " + $("vnCC").textContent.replace(/\s+/g, " ").trim());
  E(`setLang("vi")`);

  ok(errs.length === 0, loiJS(errs));
  xong();
})();
