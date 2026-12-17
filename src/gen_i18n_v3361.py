# Bản 3.36.1: bấm chọn vùng biến động ở mọi chỗ trên bản đồ; bằng chứng ảnh tại điểm.
R3361 = [
("điểm: đọc ảnh {v} ({s})…", "точка: чтение снимка {v} ({s})…", "point: reading {v} image ({s})…"),
("Bằng chứng ảnh vệ tinh tại điểm {p} (ô lưới ≈ {m} m, {l})", "Снимки-доказательства в точке {p} (ячейка сетки ≈ {m} м, {l})", "Satellite image evidence at point {p} (grid cell ≈ {m} m, {l})"),
("điểm: dựng hình…", "точка: построение рисунка…", "point: building the figure…"),
("đã xuất bằng chứng ảnh tại điểm", "снимки-доказательства в точке выгружены", "point image evidence exported"),
("đang vẽ viền {a}/{b} vùng trong khung nhìn (vùng lớn trước); phóng to để thấy hết, bấm vào chỗ có màu vẫn chọn được vùng", "показаны контуры {a} из {b} участков в пределах вида карты (сначала крупные); увеличьте масштаб, чтобы увидеть все; щелчок по окрашенному месту всё равно выбирает участок", "outlines drawn for {a} of {b} regions in the map view (largest first); zoom in to see all; clicking a coloured spot still selects its region"),
("Điểm thuộc vùng biến động #{k}", "Точка входит в участок изменений № {k}", "The point lies in change region #{k}"),
("Xem vùng", "Показать участок", "Show region"),
("Bằng chứng ảnh của vùng", "Снимки-доказательства участка", "Region image evidence"),
("ảnh vệ tinh trước – sau tại ô lưới chứa điểm; mốc ảnh theo thời điểm thay đổi của ô", "снимки до и после для ячейки сетки, содержащей точку; даты снимков по моменту изменения в ячейке", "before and after satellite images of the grid cell containing the point; image dates follow the cell's change moment"),
("Bằng chứng ảnh tại điểm", "Снимки-доказательства в точке", "Point image evidence"),
]
HELP3361 = {
  "ru": ("<li><b>Снимки Wayback по дате съёмки (3.36)</b>", """
    <li><b>Выбор участка изменений щелчком в любом месте, снимки-доказательства в точке (3.36.1)</b>: на вкладке «Участки изменений» контуры рисуются для всех участков в пределах вида карты (сначала крупные, перерисовка при сдвиге и масштабировании), а щелчок по любому окрашенному месту, входящему в участок, выбирает этот участок, даже если его контур не нарисован; щелчок с Ctrl или Shift отмечает участок. На вкладке «В точке» щелчок по карте строит ряд в этом месте; под результатом есть кнопка «Снимки-доказательства в точке» (снимки до и после для ячейки сетки, содержащей точку), а если точка входит в участок, кнопки показа участка и его снимков-доказательств.</li>"""),
  "en": ("<li><b>Wayback images by acquisition date (3.36)</b>", """
    <li><b>Select change regions by clicking anywhere, point image evidence (3.36.1)</b>: on the Change patches tab, outlines are drawn for every region in the map view (largest first, redrawn when panning and zooming), and clicking any coloured spot that belongs to a region selects it, even where no outline is drawn; Ctrl or Shift + click ticks it. On the At a point tab, clicking the map builds the series there; below the result there is a Point image evidence button (before and after images of the grid cell containing the point) and, when the point lies in a region, buttons to show the region and its image evidence.</li>"""),
}
