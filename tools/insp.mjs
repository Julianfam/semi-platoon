import * as shp from 'shapefile';
const src = await shp.open('/workspace/semi-platoon/tools/data/ne_10m_roads.shp', '/workspace/semi-platoon/tools/data/ne_10m_roads.dbf');
const c = {}; let shown=0;
for(;;){ const r = await src.read(); if (r.done) break; const p=r.value.properties; if(p.sov_a3!=='USA') continue; const k=p.type+'|'+p.level; c[k]=(c[k]||0)+1; if(p.level==='Interstate' && shown++<3) console.log(JSON.stringify(p)); }
console.log(c);
