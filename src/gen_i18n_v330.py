# Bản 3.30: sắp xếp mọi bảng theo cột.
R330 = [
("nhấp để sắp xếp: tăng dần, giảm dần, về thứ tự gốc", "нажмите для сортировки: по возрастанию, по убыванию, исходный порядок", "click to sort: ascending, descending, original order"),
("đang hiện cả {n} dòng", "показаны все строки: {n}", "showing all {n} rows"),
("đang hiện {a} / {n} dòng theo thứ tự đang xếp", "показано {a} из {n} строк в текущем порядке", "showing {a} of {n} rows in the current order"),
("hiện tất cả", "показать все", "show all"),
("thu gọn", "свернуть", "collapse"),
]
HELP330 = {
  "ru": ("<li><b>Снимок отдельно, обработка отдельно; слои и результаты (3.29)</b>", """
    <li><b>Сортировка таблиц (3.30)</b>: любую таблицу со строкой заголовков можно сортировать: щелчок по заголовку столбца сортирует по возрастанию, повторный щелчок по убыванию, третий возвращает исходный порядок (стрелки ▲ ▼ показывают текущий столбец). Числовые столбцы (в том числе числа с текстом: координаты, %, знак минус), столбцы дат (дд/мм/гггг, гггг-мм-дд) и текстовые столбцы (по правилам выбранного языка) распознаются автоматически; пустые ячейки всегда внизу, итоговые строки остаются последними; перерисованная таблица сохраняет порядок. Таблица зон изменений в «Регрессии индекса» сортируется по всем зонам (а не только по 50 видимым строкам), и CSV, GeoJSON и контуры на карте следуют этому порядку. Таблицы по общинам теперь содержат все общины, показывают первые строки в текущем порядке и кнопку «показать все».</li>"""),
  "en": ("<li><b>Fetch and run separately; layers and results (3.29)</b>", """
    <li><b>Table sorting (3.30)</b>: every table with a header row can be sorted: click a column header to sort ascending, click again for descending, a third time restores the original order (▲ ▼ arrows mark the sorted column). Numeric columns (including numbers with text such as coordinates, %, minus signs), date columns (dd/mm/yyyy, yyyy-mm-dd) and text columns (sorted by the current language) are recognised automatically; empty cells always go last and total rows stay at the bottom; a redrawn table keeps its order. The change-zone table of «Index regression» is sorted over all zones (not only the 50 visible rows), and the CSV, GeoJSON and map outlines follow the same order. Commune tables now contain every commune, show the first rows in the current order and a «show all» button.</li>"""),
}
