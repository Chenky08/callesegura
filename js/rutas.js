/* CalleSegura · comparar rutas al campus (HU-25 y HU-26) */
(function () {
  const VEL = { pie: 75, scooter: 180 };      // metros por minuto
  const BUFFER = 35;                           // metros alrededor de la ruta
  let mapa, capa, listo = false, modo = "pie", elegida = null;
  const $ = (id) => document.getElementById(id);

  function largo(p) { let d = 0; for (let k = 1; k < p.length; k++) d += CS.distancia({ lat: p[k - 1][0], lng: p[k - 1][1] }, { lat: p[k][0], lng: p[k][1] }); return d; }

  /* distancia de un punto a un segmento, en metros (aproximación plana local) */
  function distSeg(pt, a, b) {
    const kx = 111320 * Math.cos(pt.lat * Math.PI / 180), ky = 110540;
    const ax = (a[1] - pt.lng) * kx, ay = (a[0] - pt.lat) * ky, bx = (b[1] - pt.lng) * kx, by = (b[0] - pt.lat) * ky;
    const dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy;
    let t = l2 ? -(ax * dx + ay * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(ax + t * dx, ay + t * dy);
  }
  function cerca(pt, p) { let m = Infinity; for (let k = 1; k < p.length; k++) m = Math.min(m, distSeg(pt, p[k - 1], p[k])); return m; }

  function analizar(puntos) {
    const incs = CS.activas().filter((i) => cerca(i, puntos) <= BUFFER);
    const oscuros = CS.TRAMOS_OSCUROS.filter((t) => t.puntos.some((q) => cerca({ lat: q[0], lng: q[1] }, puntos) <= 20));
    const sinSem = incs.filter((i) => i.tipo === "cruce").length;
    const puntaje = incs.reduce((s, i) => s + CS.SEVERIDAD[i.sev].peso, 0) + oscuros.length;
    return { incs: incs, oscuros: oscuros, sinSem: sinSem, puntaje: puntaje, metros: largo(puntos) };
  }

  function calcular() {
    const o = CS.ORIGENES.find((x) => x.id === $("ruta-desde").value);
    const d = CS.DESTINOS.find((x) => x.id === $("ruta-hasta").value);
    return o.rutas.map((rt) => {
      const geo = CS.GEO_RUTAS && CS.GEO_RUTAS[o.id] && CS.GEO_RUTAS[o.id][d.id] && CS.GEO_RUTAS[o.id][d.id][rt.id];
      const pts = geo || [[o.lat, o.lng]].concat(rt.via, [[d.lat, d.lng]]);
      return Object.assign({ id: rt.id, puntos: pts }, analizar(pts));
    });
  }

  function razones(a) { // HU-26: por qué una ruta tiene más riesgo
    const li = [];
    const altas = a.incs.filter((i) => i.sev === "alta").length, medias = a.incs.filter((i) => i.sev === "media").length;
    if (!a.incs.length) li.push('<li class="ok-txt">' + CS.icono("i-check") + "Sin incidencias reportadas en el trayecto</li>");
    a.incs.forEach((i) => li.push("<li>" + CS.icono(i.sev === "alta" ? "i-alert" : "i-info") + '<span><a href="#incidencia/' + i.id + '">' + CS.esc(CS.TIPOS[i.tipo].nombre) +
      "</a> (severidad " + i.sev + ", " + i.estado.toLowerCase() + ") en " + CS.esc(i.ref) + "</span></li>"));
    a.oscuros.forEach((t) => li.push("<li>" + CS.icono("i-moon") + "<span>De noche pasa por un tramo con poca iluminación: " + CS.esc(t.nombre) + "</span></li>"));
    return { html: li.join(""), altas: altas, medias: medias };
  }

  function pintar() {
    const rs = calcular();
    const masCorta = rs[0].metros <= rs[1].metros ? rs[0] : rs[1];
    const menos = rs[0].puntaje <= rs[1].puntaje ? rs[0] : rs[1];
    if (!elegida || !rs.find((x) => x.id === elegida)) elegida = null;
    $("rutas-res").innerHTML = rs.map((a) => {
      const min = Math.max(1, Math.round(a.metros / VEL[modo]));
      const extra = Math.round(a.metros / VEL[modo]) - Math.round(masCorta.metros / VEL[modo]);
      const rz = razones(a);
      const etiquetas = (a === masCorta ? '<span class="badge est-reportado">Más corta</span>' : "") +
        (a === menos && a.puntaje < Math.max(rs[0].puntaje, rs[1].puntaje) ? '<span class="badge est-resuelto">' + CS.icono("i-check") + "Menos riesgo</span>" : "");
      const resumen = (rz.altas ? '<span class="badge sev-alta">' + CS.icono("i-alert") + rz.altas + (rz.altas === 1 ? " alta" : " altas") + "</span> " : "") +
        (rz.medias ? '<span class="badge sev-media">' + CS.icono("i-info") + rz.medias + (rz.medias === 1 ? " media" : " medias") + "</span>" : "");
      return '<section class="tarjeta ruta' + (elegida === a.id ? " elegida" : "") + '" aria-labelledby="ruta-' + a.id + '">' +
        '<h2 id="ruta-' + a.id + '"><span class="ruta-cab-' + a.id.toLowerCase() + '" aria-hidden="true">●</span> Ruta ' + a.id + " " + etiquetas + "</h2>" +
        "<p>" + Math.round(a.metros) + " m · " + min + " min " + (modo === "pie" ? "a pie" : "en scooter o bicicleta") + (extra > 0 ? " (+" + extra + " min)" : "") + "</p>" +
        (resumen ? "<p>" + resumen + "</p>" : '<p class="ok-txt">' + CS.icono("i-check") + " Sin incidencias reportadas</p>") +
        '<details><summary class="enlace">Ver incidencias y motivos (' + a.incs.length + ')</summary><ul class="ruta-razones">' + rz.html + "</ul></details>" +
        '<button type="button" class="btn ' + (elegida === a.id ? "btn-sec" : "btn-primario") + '" data-elegir="' + a.id + '" aria-pressed="' + (elegida === a.id) + '">' +
        (elegida === a.id ? "Ruta elegida" : "Elegir esta ruta") + "</button></section>";
    }).join("");

    capa.clearLayers();
    const colores = { A: "#B91C1C", B: "#1D4ED8" };
    const grupo = [];
    rs.forEach((a) => {
      const linea = L.polyline(a.puntos, { color: colores[a.id], weight: elegida && elegida !== a.id ? 4 : 7, opacity: elegida && elegida !== a.id ? .45 : .9 })
        .bindTooltip("Ruta " + a.id, { permanent: true, direction: "center", className: "etq-campus" });
      capa.addLayer(linea); grupo.push(linea);
      a.incs.forEach((i) => capa.addLayer(CS.marcadorInc(i).bindPopup(CS.esc(CS.TIPOS[i.tipo].nombre) + " · " + CS.esc(i.ref))));
    });
    mapa.fitBounds(L.featureGroup(grupo).getBounds(), { padding: [40, 40] });
  }

  CS.vistaRutas = function () {
    if (!listo) {
      listo = true;
      $("ruta-desde").innerHTML = CS.ORIGENES.map((o) => '<option value="' + o.id + '">' + CS.esc(o.nombre) + "</option>").join("");
      $("ruta-hasta").innerHTML = CS.DESTINOS.map((d) => '<option value="' + d.id + '">' + CS.esc(d.nombre) + "</option>").join("");
      mapa = CS.crearMapa("mapa-rutas", { zoom: 16, rueda: false });
      capa = L.layerGroup().addTo(mapa);
      $("ruta-desde").addEventListener("change", () => { elegida = null; pintar(); });
      $("ruta-hasta").addEventListener("change", () => { elegida = null; pintar(); });
      document.querySelectorAll("[data-modo-ruta]").forEach((b) => b.addEventListener("click", () => {
        modo = b.dataset.modoRuta;
        document.querySelectorAll("[data-modo-ruta]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        pintar();
      }));
      $("rutas-res").addEventListener("click", (e) => {
        const b = e.target.closest("[data-elegir]"); if (!b) return;
        elegida = b.dataset.elegir; pintar();
        CS.avisar("Elegiste la ruta " + elegida + ". Se resalta en el mapa.", "ok");
        const btn = document.querySelector('[data-elegir="' + elegida + '"]'); if (btn) btn.focus();
      });
    }
    setTimeout(() => { mapa.invalidateSize(); pintar(); }, 50);
  };
})();
