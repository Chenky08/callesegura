/* CalleSegura · mapa de peligros (HU-06 a HU-12) y utilidades de Leaflet compartidas */
(function () {
  const COLORES = { alta: "#B91C1C", media: "#D97706", baja: "#4B5563" };

  /* SVG del marcador: la severidad se distingue por forma y color */
  function svgMarcador(sev) {
    const c = COLORES[sev];
    const forma = sev === "alta"
      ? '<path d="M17 6 L28 26 H6 Z" fill="#fff"/>'
      : sev === "media"
        ? '<path d="M17 7 L27 17 L17 27 L7 17 Z" fill="#fff"/>'
        : '<circle cx="17" cy="17" r="5.5" fill="#fff"/>';
    return '<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15" fill="' + c + '" stroke="#fff" stroke-width="2.5"/>' + forma + "</svg>";
  }

  CS.iconoInc = function (sev, sel, destacado) {
    const t = sel || destacado ? 42 : 34;
    return L.divIcon({ className: "marcador" + (sel ? " sel" : "") + (destacado ? " destacado" : ""), html: svgMarcador(sev), iconSize: [t, t], iconAnchor: [t / 2, t / 2] });
  };

  CS.crearMapa = function (el, opciones) {
    const o = Object.assign({ zoom: 17, centro: [CS.CAMPUS.lat, CS.CAMPUS.lng] }, opciones || {});
    const quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mapa = L.map(el, {
      zoomControl: true, scrollWheelZoom: o.rueda !== false, keyboard: true,
      fadeAnimation: false, zoomAnimation: !quieto, markerZoomAnimation: !quieto
    }).setView(o.centro, o.zoom);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, subdomains: "abc",
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(mapa);
    L.marker([CS.CAMPUS.lat, CS.CAMPUS.lng], {
      icon: L.divIcon({ className: "etq-campus", html: "Campus UPC", iconSize: null }),
      keyboard: false, interactive: false
    }).addTo(mapa);
    return mapa;
  };

  CS.marcadorInc = function (inc, sel, destacado, atenuado) {
    const m = L.marker([inc.lat, inc.lng], {
      icon: CS.iconoInc(inc.sev, sel, destacado), opacity: atenuado ? 0.5 : 1,
      title: CS.TIPOS[inc.tipo].nombre + ", severidad " + inc.sev + ", " + inc.estado + ". " + inc.ref,
      alt: CS.TIPOS[inc.tipo].nombre, riseOnHover: true
    });
    return m;
  };

  /* ---------- Vista del mapa ---------- */
  const INICIAL = { tipo: "todos", estado: "activos", edad: "7", texto: "", orden: "recientes" };
  const f = Object.assign({}, INICIAL);
  let bannerCerrado = false;
  let mapa, capaInc, capaSem, capaCic, capaOsc, listo = false;

  function filtrar() {
    const ahora = Date.now();
    const q = f.texto.trim().toLowerCase();
    return CS.estado.incidencias.filter((i) => {
      if (f.tipo !== "todos" && i.tipo !== f.tipo) return false;
      if (i.estado === "Descartado") return false;
      if (f.estado === "activos" && CS.cerrado(i.estado)) return false;
      if (f.estado !== "activos" && f.estado !== "todos" && i.estado !== f.estado) return false;
      if (f.edad === "hoy" && new Date(i.fecha).toDateString() !== new Date().toDateString()) return false;
      if (f.edad !== "hoy" && Number(f.edad) > 0 && ahora - i.fecha > Number(f.edad) * 86400000) return false;
      if (q && !(i.ref.toLowerCase().includes(q) || CS.TIPOS[i.tipo].nombre.toLowerCase().includes(q) || i.id.toLowerCase().includes(q))) return false;
      return true;
    });
  }

  function ordenar(lista, orden) {
    const l = lista.slice();
    if (orden === "recientes") l.sort((a, b) => b.fecha - a.fecha);
    else if (orden === "confirmadas") l.sort((a, b) => b.conf - a.conf);
    else l.sort((a, b) => CS.prioridad(b) - CS.prioridad(a) || b.fecha - a.fecha);
    return l;
  }
  CS.ordenar = ordenar;

  CS.itemInc = function (i, href) {
    const t = CS.TIPOS[i.tipo];
    return '<li><a class="item-inc' + (CS.cerrado(i.estado) ? " atenuada" : "") + '" href="' + (href || "#incidencia/" + i.id) + '">' +
      '<span class="item-ico sev-' + i.sev + '">' + CS.icono(t.icono) + "</span>" +
      '<p class="item-t">' + CS.esc(t.nombre) + ' <span class="sr">, severidad ' + i.sev + "</span></p>" +
      '<p class="item-sub">' + CS.esc(i.ref) + " · " + CS.hace(i.fecha) + "</p>" +
      '<span class="item-meta">' + CS.badgeEstado(i.estado, i.responsable) + "<span>" + i.conf + (i.conf === 1 ? " confirmación" : " confirmaciones") + "</span></span>" +
      "</a></li>";
  };

  function chipsTipos() {
    const base = CS.activas();
    const cuenta = {};
    base.forEach((i) => { cuenta[i.tipo] = (cuenta[i.tipo] || 0) + 1; });
    let html = '<button type="button" class="chip" data-tipo="todos" aria-pressed="' + (f.tipo === "todos") + '">Todos · ' + base.length + "</button>";
    Object.keys(CS.TIPOS).forEach((k) => {
      const nombre = k === "vereda" ? "Vereda dañada" : k === "ciclovia" ? "Ciclovía" : k === "vehiculo" ? "Vehículo" : CS.TIPOS[k].nombre;
      html += '<button type="button" class="chip" data-tipo="' + k + '" aria-pressed="' + (f.tipo === k) + '">' + nombre + " · " + (cuenta[k] || 0) + "</button>";
    });
    document.getElementById("filtro-tipos").innerHTML = html;
  }

  function pintar() {
    const lista = ordenar(filtrar(), f.orden);
    document.getElementById("lista-n").textContent = lista.length;
    document.getElementById("mapa-lista").innerHTML = lista.length
      ? lista.map((i) => CS.itemInc(i)).join("")
      : '<li class="vacio"><p>' + (f.tipo !== "todos" ? "No hay incidencias de este tipo con los filtros elegidos." : "No hay incidencias con estos filtros.") +
        '</p><button type="button" class="btn btn-sec" id="quitar-filtros">Quitar filtros</button></li>';
    document.getElementById("lista-estado").textContent = lista.length + (lista.length === 1 ? " incidencia encontrada" : " incidencias encontradas");
    if (!mapa) return;
    capaInc.clearLayers();
    const noche = document.getElementById("capa-noche").checked;
    lista.forEach((i) => {
      const m = CS.marcadorInc(i, false, noche && CS.TIPOS[i.tipo].deNoche, CS.cerrado(i.estado));
      m.bindPopup('<p><strong>' + CS.esc(CS.TIPOS[i.tipo].nombre) + "</strong></p><p>" + CS.esc(i.ref) + " · " + CS.hace(i.fecha) + "</p><p>" +
        CS.badgeEstado(i.estado, i.responsable) + '</p><a href="#incidencia/' + i.id + '">Ver detalle</a>');
      capaInc.addLayer(m);
    });
  }

  function capas() {
    const sem = document.getElementById("capa-semaforos").checked;
    const cic = document.getElementById("capa-ciclovias").checked;
    const noche = document.getElementById("capa-noche").checked;
    if (!mapa) return;
    [[capaSem, sem], [capaCic, cic], [capaOsc, noche]].forEach(([c, v]) => { if (v) c.addTo(mapa); else c.remove(); });
    document.getElementById("mapa-principal").classList.toggle("noche", noche);
    document.querySelector(".ley-sem").hidden = !sem;
    document.querySelector(".ley-cic").hidden = !cic;
    document.querySelector(".ley-osc").hidden = !noche;
    const h = new Date().getHours();
    document.getElementById("banner-noche").hidden = bannerCerrado || noche || !(h >= 18 || h < 6);
    pintar(); // las incidencias que empeoran de noche se destacan en la vista nocturna
  }

  function iniciarMapa() {
    mapa = CS.crearMapa("mapa-principal", { zoom: 17 });
    capaInc = L.layerGroup().addTo(mapa);
    capaSem = L.layerGroup(CS.SEMAFOROS.map((s) => L.circleMarker([s.lat, s.lng], {
      radius: 8, color: "#fff", weight: 2.5, fillColor: "#166534", fillOpacity: 1
    }).bindTooltip("Cruce con semáforo: " + s.nombre)));
    capaCic = L.layerGroup(CS.CICLOVIAS.map((c) => L.polyline(c.puntos, { color: "#15803D", weight: 5, dashArray: "8 8" }).bindTooltip(c.nombre)));
    capaOsc = L.layerGroup(CS.TRAMOS_OSCUROS.map((t) => L.polyline(t.puntos, { color: "#F59E0B", weight: 8, opacity: .95 }).bindTooltip("Poca iluminación: " + t.nombre)));
  }

  CS.vistaMapa = function () {
    if (!listo) {
      listo = true;
      iniciarMapa();
      document.getElementById("filtro-tipos").addEventListener("click", (e) => {
        const b = e.target.closest("[data-tipo]"); if (!b) return;
        f.tipo = b.dataset.tipo; chipsTipos(); pintar();
      });
      document.getElementById("filtro-estado").addEventListener("change", (e) => { f.estado = e.target.value; pintar(); });
      document.getElementById("filtro-edad").addEventListener("change", (e) => { f.edad = e.target.value; pintar(); });
      document.getElementById("mapa-lista").addEventListener("click", (e) => {
        if (!e.target.closest("#quitar-filtros")) return;
        Object.assign(f, INICIAL, { orden: f.orden });
        document.getElementById("filtro-estado").value = f.estado; document.getElementById("filtro-edad").value = f.edad; document.getElementById("buscar").value = "";
        chipsTipos(); pintar(); CS.avisar("Se quitaron los filtros.");
        document.querySelector('[data-tipo="todos"]').focus();
      });
      document.getElementById("btn-cerrar-noche").addEventListener("click", () => {
        bannerCerrado = true; capas(); document.getElementById("buscar").focus();
      });
      document.getElementById("buscar").addEventListener("input", (e) => {
        f.texto = e.target.value; pintar();
        const ref = CS.REFERENCIAS.find((r) => r.nombre.toLowerCase().includes(f.texto.trim().toLowerCase()));
        if (f.texto.trim().length > 2 && ref) mapa.setView([ref.lat, ref.lng], 18);
      });
      document.querySelectorAll(".mapa-panel .tab").forEach((b) => b.addEventListener("click", () => {
        f.orden = b.dataset.orden;
        document.querySelectorAll(".mapa-panel .tab").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        pintar();
      }));
      ["capa-semaforos", "capa-ciclovias", "capa-noche"].forEach((id) => document.getElementById(id).addEventListener("change", capas));
      document.getElementById("btn-activar-noche").addEventListener("click", () => {
        document.getElementById("capa-noche").checked = true; capas();
        CS.avisar("Vista nocturna activada: los tramos con poca iluminación se marcan en ámbar.");
      });
    }
    chipsTipos(); pintar(); capas();
    setTimeout(() => mapa.invalidateSize(), 50);
  };
})();
