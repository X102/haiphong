# Bản 3.25: mở cả đa giác của vùng biến động (và vùng nghiên cứu) trong Google Earth: chép KML để dán, tải KML.
R325 = [
("Trình duyệt không cho chép vào bộ nhớ tạm: đã tải {f}. Trong Google Earth web: File → Import (hoặc «Local KML editor» → «Open KML/Z from device»); Google Earth Pro: bấm đúp tệp.",
 "Браузер не разрешил копирование в буфер обмена: загружен файл {f}. В Google Earth (веб): File → Import (или «Local KML editor» → «Open KML/Z from device»); в Google Earth Pro: дважды щёлкните файл.",
 "The browser did not allow copying to the clipboard: {f} was downloaded. In Google Earth web: File → Import (or «Local KML editor» → «Open KML/Z from device»); in Google Earth Pro: double-click the file."),
("Đã chép {t} (KML) và mở Google Earth ở tab mới. Trong Google Earth: mở một dự án, hoặc «Local KML editor» → «Create new KML file», rồi bấm Ctrl+V (hoặc Edit → Paste). Bấm đúp tên vùng để bay tới. Các lần sau geoportal chỉ chép, không mở thêm tab: sang tab đó bấm Ctrl+V (Shift + bấm để mở tab mới).",
 "Скопировано: {t} (KML), Google Earth открыт в новой вкладке. В Google Earth откройте проект или «Local KML editor» → «Create new KML file» и нажмите Ctrl+V (или Edit → Paste). Двойной щелчок по названию участка переносит к нему. Дальше геопортал только копирует и не открывает новых вкладок: перейдите в ту вкладку и нажмите Ctrl+V (Shift + щелчок откроет новую вкладку).",
 "Copied {t} (KML) and opened Google Earth in a new tab. In Google Earth, open a project, or «Local KML editor» → «Create new KML file», then press Ctrl+V (or Edit → Paste). Double-click the area name to fly to it. Next time the geoportal only copies and opens no new tab: switch to that tab and press Ctrl+V (Shift + click opens a new tab)."),
("Đã chép {t} (KML): sang tab Google Earth, bấm Ctrl+V (hoặc Edit → Paste). Shift + bấm để mở tab Google Earth mới.",
 "Скопировано: {t} (KML). Перейдите во вкладку Google Earth и нажмите Ctrl+V (или Edit → Paste). Shift + щелчок откроет новую вкладку Google Earth.",
 "Copied {t} (KML): switch to the Google Earth tab and press Ctrl+V (or Edit → Paste). Shift + click opens a new Google Earth tab."),
("Diện tích: {a} ha (mạnh {m} ha), {n} điểm ảnh", "Площадь: {a} га (сильные {m} га), {n} пикселей", "Area: {a} ha (strong {m} ha), {n} pixels"),
("Tâm: {t}; điểm đại diện (trong vùng): {p}", "Центр: {t}; представительная точка (внутри участка): {p}", "Centre: {t}; representative point (inside the area): {p}"),
("Xã, phường: {x}", "Община, квартал: {x}", "Commune, ward: {x}"),
("Hệ số góc trung bình {a} ({cs}/năm); R² trung bình {r}", "Средний наклон {a} ({cs}/год); средний R² {r}", "Mean slope {a} ({cs}/year); mean R² {r}"),
("Geoportal lớp phủ Hải Phòng", "Геопортал земного покрова Хайфона", "Hai Phong land cover geoportal"),
("Giảm", "Снижение", "Decrease"),
("Tăng", "Рост", "Increase"),
("Vùng biến động {cs} {k}", "Участки изменений {cs} {k}", "Change areas {cs} {k}"),
("vùng #{k}", "участок №{k}", "area #{k}"),
("{n} vùng", "{n} участков", "{n} areas"),
("vùng {t}", "участок «{t}»", "area «{t}»"),
("Diện tích: {a}", "Площадь: {a}", "Area: {a}"),
("tải mọi vùng thành tệp KML (Google Earth Pro, QGIS)", "загрузить все участки в файл KML (Google Earth Pro, QGIS)", "download every area as a KML file (Google Earth Pro, QGIS)"),
("chép đa giác các vùng đang hiện trong bảng (KML) và mở Google Earth; trong Google Earth bấm Ctrl+V",
 "скопировать полигоны участков, показанных в таблице (KML), и открыть Google Earth; в Google Earth нажмите Ctrl+V",
 "copy the polygons of the areas shown in the table (KML) and open Google Earth; in Google Earth press Ctrl+V"),
("mở đa giác vùng này trong Google Earth (chép KML, dán bằng Ctrl+V); Shift + bấm: mở tab mới",
 "открыть полигон этого участка в Google Earth (KML копируется, вставка Ctrl+V); Shift + щелчок: новая вкладка",
 "open this area's polygon in Google Earth (KML is copied, paste with Ctrl+V); Shift + click: new tab"),
]
HELP325 = {
  "ru": ("<li><b>Онлайн-источники во всех инструментах (3.24)</b>", """
    <li><b>Полигоны участков в Google Earth (3.25)</b>: кнопка 🌍 в каждой строке таблицы «Участки изменений», в карточке участка и над таблицей (все показанные участки) копирует полигоны в формате KML (с отверстиями и несколькими частями, цветом снижения/роста, описанием: площадь, центр, представительная точка, наклон, момент изменения, и таблицей атрибутов) и в первый раз открывает Google Earth на этом участке. В Google Earth откройте проект или «Local KML editor» → «Create new KML file» и нажмите Ctrl+V (или Edit → Paste); двойной щелчок по названию переносит к участку, где можно смотреть исторические снимки. Дальше геопортал только копирует, Shift + щелчок открывает новую вкладку. Кнопка KML загружает файл (все участки или один) для Google Earth Pro и QGIS. Та же кнопка есть у района исследования.</li>"""),
  "en": ("<li><b>Online sources in every tool (3.24)</b>", """
    <li><b>Area polygons in Google Earth (3.25)</b>: the 🌍 button in each row of the «Change areas» table, in the area card and above the table (all areas shown) copies the polygons as KML (with holes and multiple parts, decrease/increase colours, a description with area, centre, representative point, slope and time of change, and an attribute table) and the first time opens Google Earth on that area. In Google Earth, open a project or «Local KML editor» → «Create new KML file» and press Ctrl+V (or Edit → Paste); double-click the name to fly to the area and browse historical imagery. After that the geoportal only copies; Shift + click opens a new tab. The KML button downloads a file (all areas or one) for Google Earth Pro and QGIS. The study area panel has the same button.</li>"""),
}
