/* CalleSegura · navegación, inicio (HU-01, HU-02), detalle (HU-13 a HU-16) y mis reportes (HU-33, HU-34) */
(function () {
  const $ = (id) => document.getElementById(id);
  const OPERATIVAS = ["panel", "gestion", "relevo"];
  const TITULOS = {
    inicio: "Inicio", mapa: "Mapa de peligros", reportar: "Reportar un peligro", enviado: "Reporte enviado", rutas: "Comparar rutas",
    "mis-reportes": "Mis reportes", incidencia: "Detalle de incidencia", panel: "Panel operativo", gestion: "Gestionar incidencia", relevo: "Relevo de turno"
  };
  let primeraCarga = true;

  /* ---------- Inicio ---------- */
  function vistaInicio() {
    const act = CS.ordenar(CS.activas(), "recientes");
    $("resumen-cuenta").textContent = act.length + (act.length === 1 ? " activa" : " activas");
    $("resumen-hora").textContent = "Actualizado " + CS.hora(Date.now()).replace("Hoy", "hoy");
    $("resumen-lista").innerHTML = act.slice(0, 3).map((i) => CS.itemInc(i)).join("") ||
      '<li class="vacio">No hay incidencias activas en este momento.</li>';
    // Mejora de la validación (T5, EH-01): el último reporte propio y su estado, a la vista desde el inicio
    const mis = CS.estado.mis.map(CS.buscar).filter(Boolean);
    const nuevos = CS.estado.avisos.filter((a) => !a.leido).length;
    $("tus-cuerpo").innerHTML = mis.length ?
      (nuevos ? '<div class="alerta alerta-verde">' + CS.icono("i-check") + '<p class="alerta-t">' + (nuevos === 1 ? "Uno de tus reportes se resolvió" : nuevos + " de tus reportes se resolvieron") + "</p></div>" : "") +
      '<p class="texto-sec">' + (mis.length === 1 ? "Tienes 1 reporte" : "Tienes " + mis.length + " reportes") + " desde este dispositivo. El más reciente:</p>" +
      '<ul class="lista-inc">' + CS.itemInc(mis[0]) + "</ul>" :
      '<p class="texto-sec">Cuando reportes un peligro, aquí verás su estado sin necesidad de un código.</p>';
  }

  /* ---------- Detalle de incidencia ---------- */
  let mapaDet;
  function vistaIncidencia(id) {
    const i = CS.buscar(id);
    const c = $("inc-cuerpo");
    if (!i) { c.innerHTML = '<h1 id="t-inc">No encontramos la incidencia ' + CS.esc(id) + '</h1><p>Revisa el código o vuelve al mapa.</p>'; return; }
    const voto = CS.votoHoy(i.id);
    const activa = !CS.cerrado(i.estado);
    const mia = CS.estado.mis.includes(i.id);
    c.innerHTML =
      '<h1 id="t-inc">' + CS.esc(CS.TIPOS[i.tipo].nombre) + '</h1>' +
      '<p class="texto-sec">' + i.id + (mia ? " · Reportado por ti" : "") + "</p>" +
      '<div class="det-cab">' + CS.badgeSev(i.sev) + CS.badgeEstado(i.estado, i.responsable) + "</div>" +
      (i.estado === "Derivado" ? '<p class="ayuda-estado">' + CS.icono("i-info") + "<span><strong>¿Qué significa «Derivado»?</strong> El personal del campus envió el caso a la entidad que debe resolverlo" +
        (i.responsable ? ": " + CS.esc(i.responsable) : "") + ". El seguimiento continúa en esta página y se te avisará cuando se resuelva.</span></p>" : "") +
      '<div class="det-layout"><div>' +
        '<div class="tarjeta det-info">' + CS.fotoHTML(i) + CS.datosHTML(i) + "</div>" +
        '<section class="tarjeta" aria-labelledby="t-linea-inc"><h2 id="t-linea-inc">Estado de atención</h2>' + CS.lineaHTML(i) + "</section>" +
      "</div><div>" +
        (activa ? '<section class="tarjeta comunidad" aria-labelledby="t-conf"><h2 id="t-conf" tabindex="-1">Confirmación comunitaria</h2>' +
          '<p class="texto-sec">' + i.conf + (i.conf === 1 ? " persona confirmó" : " personas confirmaron") + " este peligro" +
          (i.yaNoEsta ? " · " + i.yaNoEsta + (i.yaNoEsta === 1 ? " indicó" : " indicaron") + " que ya no está" : "") + ".</p>" +
          (voto ? '<p class="ok-txt" id="voto-msg" role="status">' + (voto === "sigue" ? "Gracias por confirmar." : "Gracias, lo revisará el personal.") + "</p>" +
            '<div class="acciones"><button type="button" class="btn btn-sec btn-voto" disabled>' + (voto === "sigue" ? "Ya confirmaste hoy" : "Ya indicaste hoy que no está") + "</button></div>" :
          '<p>¿Pasaste por aquí hace poco?</p><div class="acciones"><button type="button" class="btn btn-primario" id="btn-sigue">Sigue ahí</button>' +
          '<button type="button" class="btn btn-sec" id="btn-ya-no">Ya no está</button></div>') + "</section>" :
          '<div class="tarjeta"><div class="alerta alerta-verde">' + CS.icono("i-check") + '<div><p class="alerta-t">' + (i.estado === "Descartado" ? "Incidencia descartada" : "Incidencia resuelta") + "</p><p>" + CS.esc(i.linea[i.linea.length - 1].nota) + "</p></div></div></div>") +
        '<div class="tarjeta"><div id="mapa-det" class="mapa mapa-mini" role="region" aria-label="Mapa con la ubicación de la incidencia: ' + CS.esc(i.ref) + '"></div><a class="enlace" href="#mapa">Ver en el mapa completo</a></div>' +
      "</div></div>";

    if (mapaDet) { mapaDet.remove(); mapaDet = null; }
    mapaDet = CS.crearMapa("mapa-det", { centro: [i.lat, i.lng], zoom: 18, rueda: false });
    CS.marcadorInc(i, true).addTo(mapaDet);
    setTimeout(() => mapaDet && mapaDet.invalidateSize(), 50);

    const s = $("btn-sigue"), n = $("btn-ya-no");
    if (s) s.addEventListener("click", () => {   // HU-15
      i.conf += 1; CS.estado.votos[i.id] = { tipo: "sigue", dia: new Date().toDateString() }; CS.guardar();
      vistaIncidencia(id); CS.avisar("Gracias por confirmar. Ahora son " + i.conf + " confirmaciones.", "ok"); $("t-conf").focus();
    });
    if (n) n.addEventListener("click", () => {   // HU-16
      i.yaNoEsta = (i.yaNoEsta || 0) + 1; CS.estado.votos[i.id] = { tipo: "ya-no", dia: new Date().toDateString() }; CS.guardar();
      vistaIncidencia(id); CS.avisar("Gracias, lo revisará el personal.", "ok"); $("t-conf").focus();
    });
  }

  /* ---------- Mis reportes ---------- */
  function vistaMis() {
    const av = CS.estado.avisos.filter((a) => !a.leido);
    $("mis-avisos").innerHTML = av.map((a) =>
      '<div class="alerta alerta-verde aviso-item">' + CS.icono("i-check") + '<div><p class="alerta-t">Reporte resuelto</p><p>' + CS.esc(a.texto) + '</p><p class="texto-sec">' + CS.hora(a.fecha) +
      '</p><a class="enlace" href="#incidencia/' + a.id + '" data-ver="' + a.id + '">Ver el reporte ' + a.id + '</a></div><button type="button" class="btn btn-texto" data-leido="' + a.id + '">Entendido<span class="sr">, ocultar aviso de ' + a.id + "</span></button></div>").join("");
    const mis = CS.estado.mis.map(CS.buscar).filter(Boolean);
    $("mis-lista").innerHTML = mis.length ? mis.map((i) => CS.itemInc(i)).join("") :
      '<li class="vacio"><p>Aún no has reportado ningún peligro desde este dispositivo.</p><a class="btn btn-acento" href="#reportar">Reportar un peligro</a></li>';
  }

  CS.actualizarAvisosNav = function () {
    $("nav-avisos").hidden = !CS.estado.avisos.some((a) => !a.leido);
  };

  /* ---------- Modo ciudadano / operativo ---------- */
  function aplicarModo() {
    const op = CS.estado.modo === "operativo";
    document.body.dataset.modo = CS.estado.modo;
    $("btn-modo-txt").textContent = op ? "J. Cortés · Agente (salir)" : "Personal operativo";
    $("btn-modo").setAttribute("aria-pressed", String(op));
  }

  /* ---------- Enrutador ---------- */
  function ruta() {
    const h = decodeURIComponent(location.hash.replace(/^#/, "")) || (CS.estado.modo === "operativo" ? "panel" : "inicio");
    const [vista, param] = h.split("/");
    if (vista === "contenido") return; // enlace "saltar al contenido"
    let nombre = TITULOS[vista] ? vista : "inicio";
    if (OPERATIVAS.includes(nombre) && CS.estado.modo !== "operativo") nombre = "restringido";
    if (nombre === "enviado" && !$("env-codigo").textContent) nombre = "inicio";

    document.querySelectorAll(".vista").forEach((v) => { v.hidden = v.id !== "vista-" + nombre; });
    document.body.classList.toggle("en-mapa", nombre === "mapa");
    const activo = nombre === "incidencia" ? "mapa" : nombre === "gestion" ? "panel" : nombre === "enviado" ? "reportar" : nombre;
    document.querySelectorAll(".nav-lista a").forEach((a) => {
      if (a.dataset.vista === activo) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });

    if (nombre === "inicio") vistaInicio();
    else if (nombre === "mapa") CS.vistaMapa();
    else if (nombre === "incidencia") vistaIncidencia(param);
    else if (nombre === "reportar") CS.vistaReportar();
    else if (nombre === "rutas") CS.vistaRutas();
    else if (nombre === "mis-reportes") vistaMis();
    else if (nombre === "panel") CS.vistaPanel();
    else if (nombre === "gestion") CS.vistaGestion(param);
    else if (nombre === "relevo") CS.vistaRelevo();

    document.title = (TITULOS[nombre] || "Acceso operativo") + " · CalleSegura";
    CS.actualizarAvisosNav();
    if (!primeraCarga) {
      window.scrollTo(0, 0);
      const h1 = document.querySelector("#vista-" + nombre + " h1");
      if (h1) { h1.setAttribute("tabindex", "-1"); h1.focus({ preventScroll: true }); }
    }
    primeraCarga = false;
  }

  document.addEventListener("DOMContentLoaded", () => {
    aplicarModo();
    window.addEventListener("hashchange", ruta);
    ruta();

    $("btn-modo").addEventListener("click", () => {
      CS.estado.modo = CS.estado.modo === "operativo" ? "ciudadano" : "operativo";
      CS.guardar(); aplicarModo();
      CS.avisar(CS.estado.modo === "operativo" ? "Entraste como personal operativo." : "Volviste a la vista de la comunidad.");
      location.hash = CS.estado.modo === "operativo" ? "#panel" : "#inicio";
    });
    $("btn-entrar-op").addEventListener("click", () => {
      CS.estado.modo = "operativo"; CS.guardar(); aplicarModo(); ruta();
    });
    $("btn-restablecer").addEventListener("click", () => {
      if (!window.confirm("¿Restablecer los datos de demostración? Se borrarán los reportes y cambios hechos en este navegador.")) return;
      CS.restablecer(); aplicarModo(); location.hash = "#inicio"; ruta();
      CS.avisar("Datos de demostración restablecidos.");
    });
    $("mis-avisos").addEventListener("click", (e) => {
      const v = e.target.closest("[data-ver]");
      if (v) { CS.estado.avisos.forEach((a) => { if (a.id === v.dataset.ver) a.leido = true; }); CS.guardar(); return; }
      const b = e.target.closest("[data-leido]"); if (!b) return;
      CS.estado.avisos.forEach((a) => { if (a.id === b.dataset.leido) a.leido = true; });
      CS.guardar(); vistaMis(); CS.actualizarAvisosNav(); $("t-mis").focus();
    });
    $("form-codigo").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = $("codigo-buscar").value.trim().toUpperCase();
      const err = $("err-codigo");
      err.hidden = true; $("codigo-buscar").removeAttribute("aria-invalid"); $("codigo-res").innerHTML = "";
      if (!/^CS-\d{4}-\d{4}$/.test(v)) {
        err.textContent = "Escribe el código completo, por ejemplo CS-2026-0148."; err.hidden = false;
        $("codigo-buscar").setAttribute("aria-invalid", "true"); $("codigo-buscar").focus(); return;
      }
      const i = CS.buscar(v);
      if (!i) { err.textContent = "No encontramos un reporte con el código " + v + "."; err.hidden = false; $("codigo-buscar").setAttribute("aria-invalid", "true"); $("codigo-buscar").focus(); return; }
      $("codigo-res").innerHTML = '<ul class="lista-inc">' + CS.itemInc(i) + "</ul>";
    });
  });
})();
