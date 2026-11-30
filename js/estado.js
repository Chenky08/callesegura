/* CalleSegura · estado de la aplicación y utilidades.
   No hay servidor: los datos se guardan en el navegador (localStorage) para que la demo
   conserve los reportes, confirmaciones y cambios de estado entre visitas. */
(function () {
  const CLAVE = "callesegura.v2";

  function sembrar() {
    const ahora = Date.now();
    const min = (m) => ahora - m * 60000;
    return {
      incidencias: CS.SEMILLA.map((s) => ({
        id: s.id, tipo: s.tipo, sev: s.sev, estado: s.estado, ref: s.ref, lat: s.lat, lng: s.lng,
        fecha: min(s.min), conf: s.conf, yaNoEsta: s.yaNoEsta || 0, personas: s.personas || "",
        desc: s.desc || "", foto: null, responsable: s.responsable || "",
        linea: s.linea.map((l) => ({ estado: l.estado, fecha: min(l.min), quien: l.quien, nota: l.nota }))
      })),
      mis: CS.MIS_SEMILLA.slice(),
      avisos: [{ id: "CS-2026-0131", texto: "Tu reporte CS-2026-0131 (Vereda dañada, Pasaje Tundras) fue resuelto: se reparó la losa.", fecha: min(180), leido: false }],
      votos: {},
      notas: CS.NOTAS_RELEVO.map((n) => ({ autor: n.autor, turno: n.turno, texto: n.texto, fecha: min(n.min) })),
      relevoRecibido: false,
      relevoFecha: null,
      modo: "ciudadano",
      correlativo: 151
    };
  }

  function cargar() {
    try {
      const t = localStorage.getItem(CLAVE);
      if (t) return JSON.parse(t);
    } catch (e) { /* sin almacenamiento: se usa la semilla en memoria */ }
    return sembrar();
  }

  CS.estado = cargar();

  CS.guardar = function () {
    try { localStorage.setItem(CLAVE, JSON.stringify(CS.estado)); } catch (e) { /* modo privado */ }
  };

  CS.restablecer = function () {
    CS.estado = sembrar();
    CS.guardar();
  };

  /* Utilidades */
  CS.esc = function (t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  };

  CS.distancia = function (a, b) { // metros (haversine)
    const R = 6371000, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };

  CS.hace = function (fecha) {
    const m = Math.max(0, Math.round((Date.now() - fecha) / 60000));
    if (m < 1) return "hace un momento";
    if (m < 60) return "hace " + m + " min";
    const h = Math.round(m / 60);
    if (h < 24) return "hace " + h + " h";
    const d = Math.round(h / 24);
    return d === 1 ? "ayer" : "hace " + d + " días";
  };

  CS.hora = function (fecha) {
    const d = new Date(fecha);
    let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, "0");
    const suf = h >= 12 ? "p. m." : "a. m."; h = h % 12 || 12;
    const hoy = new Date(); const ayer = new Date(Date.now() - 86400000);
    let dia;
    if (d.toDateString() === hoy.toDateString()) dia = "Hoy";
    else if (d.toDateString() === ayer.toDateString()) dia = "Ayer";
    else dia = d.toLocaleDateString("es-PE", { day: "numeric", month: "short" });
    return dia + ", " + h + ":" + m + " " + suf;
  };

  CS.cerrado = function (e) { return e === "Resuelto" || e === "Descartado"; };
  CS.activas = function () { return CS.estado.incidencias.filter((i) => !CS.cerrado(i.estado)); };
  /* Voto de la persona en este dispositivo: solo cuenta si fue hoy */
  CS.votoHoy = function (id) {
    const v = CS.estado.votos[id];
    if (!v) return null;
    if (typeof v === "string") return v;
    return v.dia === new Date().toDateString() ? v.tipo : null;
  };
  CS.buscar = function (id) { return CS.estado.incidencias.find((i) => i.id === id); };

  CS.claseEstado = function (e) {
    return { "Reportado": "est-reportado", "Verificado": "est-verificado", "En atención": "est-atencion", "Derivado": "est-derivado", "Resuelto": "est-resuelto", "Descartado": "est-derivado" }[e] || "";
  };
  CS.iconoEstado = function (e) {
    return { "Reportado": "i-send", "Verificado": "i-eye", "En atención": "i-clock", "Derivado": "i-arrow", "Resuelto": "i-check", "Descartado": "i-x" }[e] || "i-info";
  };

  CS.icono = function (id, clase) {
    return '<svg class="ico ' + (clase || "") + '" aria-hidden="true" focusable="false"><use href="#' + id + '"></use></svg>';
  };

  CS.badgeEstado = function (e, responsable) {
    const txt = e === "Derivado" && responsable ? "Derivado a " + responsable : e;
    return '<span class="badge ' + CS.claseEstado(e) + '">' + CS.icono(CS.iconoEstado(e)) + CS.esc(txt) + "</span>";
  };
  CS.badgeSev = function (s) {
    const ic = s === "alta" ? "i-alert" : "i-info";
    return '<span class="badge sev-' + s + '">' + CS.icono(ic) + "Severidad " + CS.SEVERIDAD[s].nombre.toLowerCase() + "</span>";
  };

  /* Prioridad para ordenar: severidad, luego confirmaciones (recurrencia), luego recencia */
  CS.prioridad = function (i) { return CS.SEVERIDAD[i.sev].peso * 1000 + Math.min(i.conf, 99) * 10; };

  CS.agregarLinea = function (inc, estado, quien, nota) {
    inc.linea.push({ estado: estado, fecha: Date.now(), quien: quien, nota: nota || "" });
  };

  /* Aviso accesible (región aria-live) */
  let tAviso;
  CS.avisar = function (texto, tipo) {
    const el = document.getElementById("aviso");
    if (!el) return;
    el.className = "aviso visible " + (tipo || "");
    el.textContent = texto;
    clearTimeout(tAviso);
    tAviso = setTimeout(() => { el.className = "aviso"; }, 5000);
  };
})();
