# Bản 3.35: chọn và xoá vùng biến động trong kết quả Hồi quy chỉ số.
R335 = [
("Xoá vùng đã tích ({n})", "Удалить отмеченные участки ({n})", "Delete ticked regions ({n})"),
("Tích ô đầu dòng, Ctrl hoặc Shift + nhấp viền vùng trên bản đồ, hoặc tích theo điều kiện:", "Отметьте флажок в начале строки, щёлкните контур участка на карте с Ctrl или Shift либо отметьте по условию:", "Tick the box at the start of a row, Ctrl or Shift + click a region outline on the map, or tick by condition:"),
("Tích", "Отметить", "Tick"),
("Bỏ tích hết", "Снять все отметки", "Untick all"),
("Đã xoá {n} vùng ({ha} ha) khỏi kết quả kỳ này; điểm ảnh của chúng không được tính.", "Из результатов этого периода удалено участков: {n} ({ha} га); их пиксели не учитываются.", "{n} regions ({ha} ha) removed from this period's results; their pixels are not counted."),
("Khôi phục tất cả", "Восстановить все", "Restore all"),
("Danh sách vùng đã xoá", "Список удалённых участков", "Removed regions"),
("Khôi phục", "Восстановить", "Restore"),
("đã xoá {n} vùng khỏi kết quả (khôi phục được)", "удалено участков: {n} (можно восстановить)", "removed {n} regions from the results (can be restored)"),
("đã tích {n} vùng", "отмечено участков: {n}", "ticked {n} regions"),
("đã khôi phục {n} vùng", "восстановлено участков: {n}", "restored {n} regions"),
("Xoá vùng này", "Удалить этот участок", "Delete this region"),
("đã xoá vùng #{k} khỏi kết quả (khôi phục được)", "участок № {k} удалён из результатов (можно восстановить)", "region #{k} removed from the results (can be restored)"),
("vùng đã xoá (không tính)", "удалённые участки (не учитываются)", "removed regions (not counted)"),
("vùng đã xoá khỏi kết quả (không tính)", "участок удалён из результатов (не учитывается)", "region removed from the results (not counted)"),
("Đã xoá thủ công {n} vùng ({ha} ha) khỏi kết quả kỳ {k}; các số liệu trên đã không tính chúng. Khôi phục ở thẻ «Vùng biến động».", "Вручную удалено из результатов периода {k} участков: {n} ({ha} га); приведённые выше показатели их не учитывают. Восстановить можно на вкладке «Участки изменений».", "{n} regions ({ha} ha) were removed by hand from the results of period {k}; the figures above exclude them. Restore them on the Change patches tab."),
("diện tích nhỏ hơn (ha)", "площадь меньше (га)", "area smaller than (ha)"),
("R² trung bình nhỏ hơn", "средний R² меньше", "mean R² below"),
("mọi vùng giảm", "все участки уменьшения", "all decrease regions"),
("mọi vùng tăng", "все участки увеличения", "all increase regions"),
("nước ↔ đất chiếm trên (%)", "доля вода ↔ суша больше (%)", "water ↔ land share above (%)"),
("thời điểm không rõ (vùng đã tính)", "момент не определён (для рассчитанных участков)", "timing unclear (computed regions)"),
("trong khung nhìn bản đồ", "в пределах текущего вида карты", "within the current map view"),
("tâm nằm trong vùng", "центр внутри территории", "centre inside area"),
("tâm nằm ngoài vùng", "центр вне территории", "centre outside area"),
]
HELP335 = {
  "ru": ("<li><b>Тепловые аномалии и воды побережья (3.34)</b>", """
    <li><b>Удаление участков изменений в результатах регрессии (3.35)</b>: на вкладке «Участки изменений» участки отмечаются флажком в начале строки (общим с «Снимками-доказательствами»), щелчком по контуру на карте с Ctrl или Shift либо по условию: площадь меньше заданной, низкий средний R², все участки уменьшения или увеличения, большая доля перехода вода ↔ суша, неопределённый момент, в пределах вида карты, центр внутри или вне выбранной территории. «Удалить отмеченные участки» и «Удалить этот участок» исключают их пиксели из результатов: площади, таблицы, выводы, карты (удалённое показано серым), CSV, GeoJSON, KML, снимки-доказательства и отчёт пересчитываются, номера остальных участков сохраняются. Удаление сохраняется при смене порогов и проверки значимости; участки восстанавливаются по одному или все сразу.</li>"""),
  "en": ("<li><b>Coastal thermal and water (3.34)</b>", """
    <li><b>Deleting change regions from regression results (3.35)</b>: on the Change patches tab, tick regions with the box at the start of a row (shared with Image evidence), Ctrl or Shift + click an outline on the map, or tick by condition: area below a value, low mean R², all decrease or increase regions, a large water ↔ land share, unclear timing, within the map view, centre inside or outside a chosen area. Delete ticked regions and Delete this region exclude their pixels from the results: areas, tables, findings, maps (removed parts in grey), CSV, GeoJSON, KML, image evidence and the report are recomputed, and the remaining regions keep their numbers. Deletions survive changes of thresholds and significance testing; regions can be restored one by one or all at once.</li>"""),
}
