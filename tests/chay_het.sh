#!/bin/bash
# Chạy mọi bài thử của trang lấy mẫu. Cần: node, python (rasterio, geopandas, pymupdf cho bài thử PDF có toạ độ), /tmp/nt/node_modules
# (npm install jsdom@24.1.3 leaflet@1.9.4 proj4@2.9.2 geotiff@2.1.3 @geoman-io/leaflet-geoman-free@2.20.2 flatgeobuf@4.5.0 osmtogeojson@3.0.0-beta.5 polygon-clipping@0.15.7 fake-indexeddb@6.0.0)
cd "$(dirname "$0")"
[ -f /tmp/fx/data/manifest.json ] || python3 mk_fixtures.py
[ -f /tmp/fx/data/pc/items.json ] || python3 mk_fx34.py
[ -f /tmp/fx/data/ov/dap_an.json ] || python3 mk_fx310.py
[ -f /tmp/fx/data/manifest311.json ] || python3 mk_fx311.py
[ -f /tmp/fx/data/manifest337.json ] || python3 mk_fx337.py
python3 tach_js.py > /dev/null
PV=../phuc_vu_cuc_bo.py; [ -f $PV ] || PV=../tools/phuc_vu_cuc_bo.py
python3 $PV /tmp/fx/data 8765 > /tmp/fx/srv.log 2>&1 & SP=$!
sleep 1.5
F=0
for t in ${@:-t_core t_vung t_sai t_cog t_dom t_vung_dom t_vung2_dom t_geo_dom t_v21_dom t_v22_dom t_v23_dom t_v24_dom t_v25_dom t_v26_dom t_v27_dom t_v271_dom t_v28_dom t_v281_dom t_v282_dom t_v29_dom t_v30_dom t_v31_dom t_v32_dom t_v33_dom t_v34_dom t_v35_dom t_v36_dom t_v37_dom t_v38_dom t_v39_dom t_v310_dom t_v311_dom t_v312_dom t_v313_dom t_v314_dom t_v315_dom t_v316_dom t_v3161_dom t_v317_dom t_v3171_dom t_v318_dom t_v3181_dom t_v319_dom t_v3191_dom t_v320_dom t_v321_dom t_v3211_dom t_v3212_dom t_v3213_dom t_v322_dom t_v3221_dom t_v3221b_dom t_v323_dom t_v324_dom t_v325_dom t_v326_dom t_v327_dom t_v328_dom t_mh_core t_v3281_dom t_v329_dom t_v330_dom t_cd_core t_v331_dom t_v332_core t_v332_dom t_v332pl_dom t_v333_dom t_nh_core t_v334_dom t_v335_dom t_v3361_dom t_v337_dom t_ung_dung_shim t_giai_nen t_tgmux t_pwa_dom t_sw t_gas}; do
  [ -n "$CHITIET" ] && { NM=${NM:-/tmp/nt/node_modules} timeout 200 node $t.js 2>&1 | grep -v "^  ok" | head -30; }
  KQ="$(NM=${NM:-/tmp/nt/node_modules} timeout 200 node $t.js 2>&1 | grep -v '^   ' | grep 'LỖI\|ĐẠT' | cut -c1-220 | tr '\n' ' ')"
  echo "== $t: $KQ"
  case "$KQ" in *"TẤT CẢ ĐẠT"*) ;; *) F=1;; esac
done
kill $SP 2>/dev/null
if [ -z "$1" ]; then                        # bài thử Python: relay AI (máy chủ giả), OSM
  for t in t_ai_relay t_osm_py t_colab27 t_colab311 t_xh_core t_hq_core t_gs_core t_dsas_core t_vbd_core t_anh2bd_core; do
    [ -f $t.py ] || continue
    KQ="$(timeout 200 python3 $t.py 2>&1 | grep 'LỖI\|ĐẠT' | cut -c1-220 | tr '\n' ' ')"
    echo "== $t: $KQ"
    case "$KQ" in *"TẤT CẢ ĐẠT"*) ;; *) F=1;; esac
  done
fi
exit $F
