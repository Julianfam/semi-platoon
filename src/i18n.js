export const STR = {
  en: {
    title: 'Semi Platoon Network', sub: 'Autonomous electric trucks drafting across the USA',
    spec: 'Speculative visualization', specLong: 'Speculative visualization — not official Tesla data, not affiliated with Tesla.',
    trucks: 'Trucks on road', platoons: 'Platoons', largest: 'Largest', saved: 'Energy saved', savePct: 'Fleet savings', co2: 'Grid CO₂ avoided', diesel: 'Diesel-equivalent saved', platShare: 'Miles in platoons',
    controls: 'Controls', speed: 'Time speed', density: 'Truck density', mega: '70-truck mega-convoy', megaHint: 'Bay Area → New York on I-80; feeders from LA, Boise, Denver, KC, Dallas, St. Louis and Minneapolis merge in.',
    labels: 'City labels', flow: 'Traffic glow', reset: 'Restart', about: 'About & sources', map: 'Map', chase: 'Chase', follow: 'Follow', unfollow: 'Stop following', close: 'Close',
    pause: 'Pause', play: 'Play', day: 'Day', tip: 'Tap a truck or convoy to inspect it. Drag to pan, pinch or scroll to zoom.',
    role_lead: 'Platoon leader', role_middle: 'Drafting (middle)', role_tail: 'Drafting (last)', role_solo: 'Driving solo', role_joining: 'Closing the gap', role_charge: 'Charging (Megacharger)', role_wait: 'Staging at hub', role_queue: 'At depot',
    from: 'From', to: 'To', battery: 'Battery', spd: 'Speed', remaining: 'Remaining', platoon: 'Platoon', trucksN: 'trucks', savingNow: 'Saving now', tripSaved: 'Saved this trip', pos: 'Position',
    gapClose: 'Gap to platoon', megaStatus: 'Mega-convoy', megaBuilding: 'building', megaPeak: 'peak', megaArrived: 'arrived — fanning out on the East Coast', megaQueued: 'staging',
    chaseHint: 'Real spacing ≈ 15 m (≈0.5 s). Air streaks: orange = full drag, cyan = shielded.', chaseNone: 'Select a truck on the map to ride along.',
    viewChase: 'Behind', viewSide: 'Side', viewTop: 'Aerial', legend_solo: 'Solo', legend_plat: 'Platoon (colour = convoy)', legend_mega: 'Mega-convoy', legend_charge: 'Charging',
    mapNote: 'Map spacing exaggerated (≈0.5 mi) so convoys are visible; energy uses ≈15 m gaps.', lang: 'ES',
    simTime: 'Sim clock', jump: '⏩ Jump to the 70-truck convoy', jumpCta: '★ Watch 70 trucks become one convoy ⏩', ff: 'Fast-forwarding', joinedFrom: 'from', joinedAt: 'joined at', watch: 'watch', ver: 'v0.2',
  },
  es: {
    title: 'Red de Pelotones de Semis', sub: 'Camiones eléctricos autónomos ahorrando energía en convoy por EE. UU.',
    spec: 'Visualización especulativa', specLong: 'Visualización especulativa — no son datos oficiales de Tesla ni hay afiliación con Tesla.',
    trucks: 'Camiones en ruta', platoons: 'Pelotones', largest: 'Mayor', saved: 'Energía ahorrada', savePct: 'Ahorro de la flota', co2: 'CO₂ de red evitado', diesel: 'Diésel equivalente ahorrado', platShare: 'Millas en pelotón',
    controls: 'Controles', speed: 'Velocidad del tiempo', density: 'Densidad de camiones', mega: 'Mega-convoy de 70 camiones', megaHint: 'Bahía de San Francisco → Nueva York por la I-80; se suman camiones de LA, Boise, Denver, KC, Dallas, St. Louis y Minneapolis.',
    labels: 'Nombres de ciudades', flow: 'Brillo del tráfico', reset: 'Reiniciar', about: 'Acerca de y fuentes', map: 'Mapa', chase: '3D', follow: 'Seguir', unfollow: 'Dejar de seguir', close: 'Cerrar',
    pause: 'Pausa', play: 'Reanudar', day: 'Día', tip: 'Toca un camión o convoy para verlo. Arrastra para mover, pellizca o usa la rueda para acercar.',
    role_lead: 'Líder del pelotón', role_middle: 'Al rebufo (en medio)', role_tail: 'Al rebufo (último)', role_solo: 'Solo', role_joining: 'Cerrando la distancia', role_charge: 'Cargando (Megacharger)', role_wait: 'Esperando en el nodo', role_queue: 'En el depósito',
    from: 'Desde', to: 'Hacia', battery: 'Batería', spd: 'Velocidad', remaining: 'Restante', platoon: 'Pelotón', trucksN: 'camiones', savingNow: 'Ahorro ahora', tripSaved: 'Ahorrado en el viaje', pos: 'Posición',
    gapClose: 'Distancia al pelotón', megaStatus: 'Mega-convoy', megaBuilding: 'formándose', megaPeak: 'máximo', megaArrived: 'llegó — se reparte por la costa este', megaQueued: 'preparándose',
    chaseHint: 'Separación real ≈ 15 m (≈0,5 s). Estelas de aire: naranja = arrastre total, cian = protegido.', chaseNone: 'Elige un camión en el mapa para acompañarlo.',
    viewChase: 'Detrás', viewSide: 'Lateral', viewTop: 'Aérea', legend_solo: 'Solo', legend_plat: 'Pelotón (color = convoy)', legend_mega: 'Mega-convoy', legend_charge: 'Cargando',
    mapNote: 'En el mapa la separación está exagerada (≈0,8 km) para que se vean; la energía usa ≈15 m.', lang: 'EN',
    simTime: 'Reloj', jump: '⏩ Saltar al convoy de 70 camiones', jumpCta: '★ Mira 70 camiones volverse un convoy ⏩', ff: 'Adelantando el tiempo', joinedFrom: 'desde', joinedAt: 'se unieron en', watch: 'ver', ver: 'v0.2',
  },
};
export const ABOUT = {
  en: `<h2>About this simulation</h2>
<p class="warn"><b>Speculative visualization.</b> Not official Tesla data and not affiliated with Tesla. Trucks, routes, depots and the convoy are invented to show how a connected, autonomous electric freight network <i>could</i> look.</p>
<h3>How it works</h3>
<ul><li>Each truck has an origin, destination, battery and cruise speed (59–66 mph). Routes follow a simplified interstate graph (I-5, I-8, I-10, I-15, I-20, I-25, I-40, I-70, I-80, I-90, I-94, I-95 and connectors) following real interstate shapes (Natural Earth).</li>
<li>When a truck sees another one ahead on the same corridor (≤ 35 mi) whose route stays shared for ≥ 40 mi, it speeds up (up to +10 mph), closes the gap and couples. Before its route diverges it opens the gap and splits off.</li>
<li>Platoons stop together at a node to charge when the weakest battery can't reach the next one (750 kW per truck, to ~92%).</li>
<li>On the map, platoon spacing is drawn at ~0.5 mi so you can see it; the energy model assumes ~0.5 s (~15 m) gaps. The chase view shows ~15 m.</li></ul>
<h3>Energy numbers (approximate)</h3>
<ul><li><b>Consumption:</b> 1.7 kWh/mi at ~60 mph (PepsiCo average reported in NACFE's Run on Less – Electric DEPOT, 2023; Tesla states “&lt;2 kWh/mi”; ArcBest pilot 1.55, DHL pilot 1.72 kWh/mi). Scaled with speed² for the aero share.</li>
<li><b>Range:</b> ~500 mi (Tesla claim) → usable battery modeled as ~850 kWh (assumption).</li>
<li><b>Drafting savings used:</b> leader −4%, middle trucks −12%, last truck −10%.</li>
<li>NREL track tests, 2 trucks (Lammert et al., SAE 2014-01-2438): leader 2.7–5.3%, trailer 2.8–9.7%, team 3.7–6.4%.</li>
<li>NRC Canada / Transport Canada with NREL &amp; UC Berkeley PATH, 3 trucks with CACC (McAuliffe et al., SAE 2018-01-1181): leader up to ~10% at 4 m, middle up to ~17%, last up to ~13% at 10–20 m; team ~13% at 4 m, ~4.5% at 87 m.</li>
<li>Lu &amp; Shladover (PATH), 3 trucks: leader 4–5%, followers 10–14%. NACFE review: ~4% leader, ~10% follower for 2-truck platoons.</li>
<li><b>Big caveat:</b> those tests used diesel trucks and 2–3 truck platoons. Applying the same percentages to a 70-truck electric convoy is an extrapolation; cut-ins, traffic, hills, curves, cooling and regulation all reduce real savings.</li>
<li><b>CO₂:</b> US grid average ≈0.37 kg CO₂/kWh (EIA, ~0.81 lb/kWh, 2023). Diesel-equivalent: same % on a ~6.5 mpg diesel truck, 10.18 kg CO₂/gal (EPA).</li></ul>
<h3>Sources</h3>
<ul class="src"><li>NREL – Truck Platooning Testing: research-hub.nlr.gov/en/publications/nrel-highlight-truck-platooning-testing</li>
<li>Transport Canada – Influences on energy savings of heavy trucks using CACC: tc.canada.ca (ecoTECHNOLOGY for Vehicles)</li>
<li>NREL – Potentials for Platooning in U.S. Highway Freight Transport (Muratori et al., 2017): docs.nlr.gov/docs/fy17osti/67618.pdf</li>
<li>electrive.com (2023-08-15) &amp; Electrek (2023-08-04): PepsiCo 1.7 kWh/mi, 750 kW Megachargers</li>
<li>Transport Topics: ArcBest &amp; DHL Tesla Semi pilots (1.55 / 1.72 kWh/mi)</li>
<li>Run on Less – Electric DEPOT results (NACFE, Nov 2023)</li>
<li>Map: us-atlas (US Census Bureau cartographic boundaries) and world-atlas (Natural Earth); interstate shapes from Natural Earth 10m roads (public domain), simplified. All free.</li></ul>
<p class="muted">v0.2 · Part of Tiny Worlds. Built with three.js (MIT).</p>`,
  es: `<h2>Acerca de esta simulación</h2>
<p class="warn"><b>Visualización especulativa.</b> No son datos oficiales de Tesla ni hay afiliación con Tesla. Los camiones, rutas, depósitos y el convoy son inventados para mostrar cómo <i>podría</i> verse una red de carga eléctrica autónoma y conectada.</p>
<h3>Cómo funciona</h3>
<ul><li>Cada camión tiene origen, destino, batería y velocidad de crucero (59–66 mph). Las rutas siguen un grafo simplificado de autopistas interestatales (I-5, I-8, I-10, I-15, I-20, I-25, I-40, I-70, I-80, I-90, I-94, I-95 y conectores) siguiendo el trazado real de las interestatales (Natural Earth).</li>
<li>Si un camión ve otro adelante en el mismo corredor (≤ 35 mi) y sus rutas siguen juntas ≥ 40 mi, acelera (hasta +10 mph), cierra la distancia y se acopla. Antes de que su ruta se separe, abre la distancia y se desprende.</li>
<li>Los pelotones paran juntos a cargar en un nodo si la batería más baja no alcanza al siguiente (750 kW por camión, hasta ~92%).</li>
<li>En el mapa la separación se dibuja a ~0,8 km para que se vea; el modelo de energía supone ~0,5 s (~15 m). La vista de persecución muestra ~15 m.</li></ul>
<h3>Números de energía (aproximados)</h3>
<ul><li><b>Consumo:</b> 1,7 kWh/milla a ~60 mph (promedio de PepsiCo en Run on Less – Electric DEPOT de NACFE, 2023; Tesla dice “&lt;2 kWh/milla”; piloto de ArcBest 1,55, de DHL 1,72). Escalado con la velocidad² para la parte aerodinámica.</li>
<li><b>Autonomía:</b> ~500 millas (dato de Tesla) → batería útil modelada en ~850 kWh (supuesto).</li>
<li><b>Ahorro por rebufo usado:</b> líder −4%, camiones del medio −12%, último −10%.</li>
<li>Pruebas de NREL, 2 camiones (Lammert et al., SAE 2014-01-2438): líder 2,7–5,3%, seguidor 2,8–9,7%, equipo 3,7–6,4%.</li>
<li>NRC Canadá / Transport Canada con NREL y UC Berkeley PATH, 3 camiones con CACC (McAuliffe et al., SAE 2018-01-1181): líder hasta ~10% a 4 m, medio hasta ~17%, último hasta ~13% a 10–20 m; equipo ~13% a 4 m, ~4,5% a 87 m.</li>
<li>Lu y Shladover (PATH), 3 camiones: líder 4–5%, seguidores 10–14%. Revisión de NACFE: ~4% líder, ~10% seguidor en pelotones de 2.</li>
<li><b>Advertencia importante:</b> esas pruebas fueron con camiones diésel y pelotones de 2–3. Aplicar esos porcentajes a un convoy eléctrico de 70 es una extrapolación; cortes de otros vehículos, tráfico, cuestas, curvas, refrigeración y normas reducen el ahorro real.</li>
<li><b>CO₂:</b> promedio de la red de EE. UU. ≈0,37 kg CO₂/kWh (EIA, ~0,81 lb/kWh, 2023). Diésel equivalente: mismo % en un camión diésel de ~6,5 mpg, 10,18 kg CO₂/galón (EPA).</li></ul>
<h3>Fuentes</h3>
<ul class="src"><li>NREL – Truck Platooning Testing: research-hub.nlr.gov/en/publications/nrel-highlight-truck-platooning-testing</li>
<li>Transport Canada – Influences on energy savings of heavy trucks using CACC: tc.canada.ca (ecoTECHNOLOGY for Vehicles)</li>
<li>NREL – Potentials for Platooning in U.S. Highway Freight Transport (Muratori et al., 2017): docs.nlr.gov/docs/fy17osti/67618.pdf</li>
<li>electrive.com (15-08-2023) y Electrek (04-08-2023): PepsiCo 1,7 kWh/milla, Megachargers de 750 kW</li>
<li>Transport Topics: pilotos de Tesla Semi de ArcBest y DHL (1,55 / 1,72 kWh/milla)</li>
<li>Resultados de Run on Less – Electric DEPOT (NACFE, nov. 2023)</li>
<li>Mapa: us-atlas (límites cartográficos del US Census Bureau) y world-atlas (Natural Earth); trazado de autopistas de Natural Earth 10m roads (dominio público), simplificado. Todo gratuito.</li></ul>
<p class="muted">v0.2 · Parte de Micro Mundos. Hecho con three.js (MIT).</p>`,
};
