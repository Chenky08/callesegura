/* CalleSegura · panel operativo (HU-36, HU-37), gestión (HU-41, HU-43, HU-44, HU-45) y relevo (HU-46) */
(function () {
  const $ = (id) => document.getElementById(id);
  const AGENTE = "J. Cortés, agente de seguridad";
  let orden = "prioridad", listoPanel = false, listoRelevo = false;

  function hoy(f) { return new Date(f).toDateString() === new Date().toDateString(); }

  function posibleDup(i) {
    return CS.activas().find((o) => o.id !== i.id && o.tipo === i.tipo && CS.distancia(o, i) < 50 && o.fecha > i.fecha);
  }

  /* ---------- Panel ---------- */
  function pintarPanel() {
    const act = CS.activas();
    const nuevas = CS.estado.incidencias.filter((i) => hoy(i.fecha)).length;
    const resueltas = CS.estado.incidencias.filter((i) => i.estado === "Resuelto" && hoy(i.linea[i.linea.length - 1].fecha)).length;
    $("panel-turno").textContent = "Turno noche · 6:00 p. m. a 12:00 a. m. · " + AGENTE;
    $("panel-kpis").innerHTML =
      '<li class="kpi kpi-a"><strong>' + act.length + "</strong><span>Incidencias activas</span></li>" +
      '<li class="kpi kpi-b"><strong>' + nuevas + "</strong><span>Nuevas hoy</span></li>" +
      '<li class="kpi kpi-c"><strong>' + resueltas + "</strong><span>Resueltas hoy</span></li>";
    const lista = CS.ordenar(act, orden);
    $("bandeja").innerHTML = lista.length ? lista.map((i) => {
      const d = posibleDup(i);
      return '<li class="band-item"><span class="badge sev-' + i.sev + '">' + CS.icono(i.sev === "alta" ? "i-alert" : "i-info") + CS.SEVERIDAD[i.sev].nombre + "</span>" +
        "<div><p class=\"item-t\">" + i.id + " · " + CS.esc(CS.TIPOS[i.tipo].nombre) + '</p><p class="item-sub">' + CS.esc(i.ref) + " · " + CS.hace(i.fecha) + " · " +
        i.conf + (i.conf === 1 ? " confirmación" : " confirmaciones") + "</p>" +
        (d ? '<span class="etiqueta">Posible duplicado de ' + d.id + "</span> " : "") +
        (i.yaNoEsta >= 3 ? '<span class="etiqueta">Posiblemente resuelta (' + i.yaNoEsta + " personas indicaron que ya no está)</span>" : "") + "</div>" +
        '<div class="band-acc">' + CS.badgeEstado(i.estado, i.responsable) + '<a class="btn btn-texto" href="#gestion/' + i.id + '">Gestionar<span class="sr"> ' + i.id + "</span></a></div></li>";
    }).join("") : '<li class="vacio">No hay incidencias activas.</li>';
  }

  CS.vistaPanel = function () {
    if (!listoPanel) {
      listoPanel = true;
      document.querySelectorAll("[data-orden-panel]").forEach((b) => b.addEventListener("click", () => {
        orden = b.dataset.ordenPanel;
        document.querySelectorAll("[data-orden-panel]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        pintarPanel();
        CS.avisar("Bandeja ordenada por " + b.textContent.toLowerCase() + ".");
      }));
    }
    pintarPanel();
  };

  /* ---------- Gestión de una incidencia ---------- */
  function lineaHTML(i) {
    return '<ol class="linea-t">' + i.linea.map((l) => '<li><p class="lt-e">' + CS.esc(l.estado) + '</p><p class="lt-m">' + CS.hora(l.fecha) + " · " + CS.esc(l.quien) + "</p>" +
      (l.nota ? "<p>" + CS.esc(l.nota) + "</p>" : "") + "</li>").join("") + "</ol>";
  }
  CS.lineaHTML = lineaHTML;

  CS.vistaGestion = function (id) {
    const i = CS.buscar(id);
    const c = $("gest-cuerpo");
    if (!i) { c.innerHTML = '<h1 id="t-gest">No encontramos la incidencia ' + CS.esc(id) + "</h1>"; return; }
    const d = posibleDup(i);
    const cerrada = CS.cerrado(i.estado);
    const opciones = CS.ESTADOS.filter((e) => e !== "Reportado" && e !== "Resuelto")
      .map((e) => '<option value="' + e + '"' + (e === i.estado ? " selected" : "") + ">" + (e === "Derivado" ? "Derivado (enviar a la entidad responsable)" : e) + "</option>").join("");
    c.innerHTML =
      '<h1 id="t-gest">' + i.id + " · " + CS.esc(CS.TIPOS[i.tipo].nombre) + "</h1>" +
      '<div class="det-cab">' + CS.badgeSev(i.sev) + CS.badgeEstado(i.estado, i.responsable) + "</div>" +
      '<div class="gest-layout"><div>' +
        '<div class="tarjeta det-info">' + fotoHTML(i) + datosHTML(i) + "</div>" +
        (d ? '<div class="tarjeta"><div class="alerta alerta-ambar">' + CS.icono("i-alert") + '<div><p class="alerta-t">Posible duplicado</p><p>' + d.id + " · " +
          CS.esc(CS.TIPOS[d.tipo].nombre) + " · a " + Math.round(CS.distancia(d, i)) + " m · enviado " + CS.hace(d.fecha) + '</p></div></div><a class="enlace" href="#gestion/' + d.id + '">Revisar ' + d.id + "</a></div>" : "") +
        '<section class="tarjeta" aria-labelledby="t-linea"><h2 id="t-linea">Línea de tiempo</h2>' + lineaHTML(i) + "</section>" +
      "</div><div>" +
        (cerrada ? '<div class="tarjeta"><div class="alerta alerta-verde">' + CS.icono("i-check") + '<div><p class="alerta-t">' + (i.estado === "Descartado" ? "Incidencia descartada" : "Incidencia cerrada") + '</p><p>' +
          (i.estado === "Descartado" ? "No se muestra en el mapa." : "Se avisó a las personas que la reportaron o confirmaron.") + "</p></div></div></div>" +
          '<form class="tarjeta" id="form-reabrir" novalidate aria-labelledby="t-reabrir"><h2 id="t-reabrir">Reabrir incidencia</h2><p class="texto-sec">Úsalo si alguien indica que el peligro continúa.</p>' +
          '<div class="campo"><label for="r-nota">Motivo (obligatorio)</label><textarea id="r-nota" rows="2" aria-describedby="err-rnota"></textarea><p class="err" id="err-rnota" hidden></p></div>' +
          '<button type="submit" class="btn btn-sec btn-bloque">Reabrir</button></form>' :
        (i.estado === "Reportado" ?
          '<section class="tarjeta" aria-labelledby="t-ver"><h2 id="t-ver">Verificar en el lugar</h2><p class="texto-sec">Confirma que el peligro existe antes de derivarlo o atenderlo.</p>' +
          '<div class="campo"><label for="ver-nota">Nota de verificación o motivo</label><input id="ver-nota" placeholder="Ej.: Se comprobó en el lugar" aria-describedby="err-vnota"><p class="err" id="err-vnota" hidden></p></div>' +
          '<button type="button" class="btn btn-primario btn-bloque" id="btn-verificar">Marcar como verificada</button>' +
          '<button type="button" class="btn btn-texto btn-bloque" id="btn-no-procede">No procede</button></section>' : "") +
        '<form class="tarjeta" id="form-estado" novalidate aria-labelledby="t-act"><h2 id="t-act">Actualizar estado</h2>' +
          '<div class="campo"><label for="g-estado">Estado</label><select id="g-estado">' + opciones + "</select></div>" +
          '<div class="campo" id="campo-derivar"><label for="g-derivar">Entidad responsable a la que se envía</label><select id="g-derivar" aria-describedby="err-derivar"><option value="">Elige un responsable</option>' +
            CS.RESPONSABLES.map((r) => "<option" + (r === i.responsable ? " selected" : "") + ">" + CS.esc(r) + "</option>").join("") + '</select><p class="err" id="err-derivar" hidden></p></div>' +
          '<div class="campo"><label for="g-nota">Nota (obligatoria)</label><textarea id="g-nota" rows="3" aria-describedby="err-gnota"></textarea><p class="err" id="err-gnota" hidden></p></div>' +
          '<button type="submit" class="btn btn-primario btn-bloque">Guardar cambio</button></form>' +
        '<form class="tarjeta" id="form-cierre" novalidate aria-labelledby="t-cierre"><h2 id="t-cierre">Cerrar incidencia</h2>' +
          '<p class="texto-sec">Indica qué se hizo. Se avisará a las ' + i.conf + (i.conf === 1 ? " persona que reportó" : " personas que reportaron") + " o confirmaron.</p>" +
          '<div class="campo"><label for="c-nota">Qué se hizo (obligatorio)</label><textarea id="c-nota" rows="2" aria-describedby="err-cnota"></textarea><p class="err" id="err-cnota" hidden></p></div>' +
          '<button type="submit" class="btn btn-primario btn-bloque">Cerrar y notificar</button></form>') +
      "</div></div>";

    if (cerrada) {   // HU-45: reabrir
      $("form-reabrir").addEventListener("submit", (e) => {
        e.preventDefault();
        const nota = $("r-nota").value.trim();
        if (!nota) { $("err-rnota").textContent = "Indica por qué se reabre."; $("err-rnota").hidden = false; $("r-nota").setAttribute("aria-invalid", "true"); $("r-nota").focus(); return; }
        i.estado = "En atención"; CS.agregarLinea(i, "En atención", AGENTE, "Reabierta: " + nota);
        CS.guardar(); CS.vistaGestion(id); CS.avisar(i.id + " se reabrió y está en atención.", "ok"); $("t-gest").focus();
      });
      return;
    }
    const selEstado = $("g-estado"), campoDer = $("campo-derivar");
    const toggle = () => { campoDer.hidden = selEstado.value !== "Derivado"; };
    selEstado.addEventListener("change", toggle); toggle();

    const bv = $("btn-verificar");
    if (bv) {
      bv.addEventListener("click", () => {   // HU-41
        i.estado = "Verificado"; CS.agregarLinea(i, "Verificado", AGENTE, $("ver-nota").value.trim() || "Se comprobó en el lugar.");
        CS.guardar(); CS.vistaGestion(id); CS.avisar(i.id + " quedó verificada.", "ok"); $("t-gest").focus();
      });
      $("btn-no-procede").addEventListener("click", () => {   // HU-41: descartar con motivo
        const motivo = $("ver-nota").value.trim();
        if (!motivo) { $("err-vnota").textContent = "Escribe el motivo para descartarla."; $("err-vnota").hidden = false; $("ver-nota").setAttribute("aria-invalid", "true"); $("ver-nota").focus(); return; }
        i.estado = "Descartado"; CS.agregarLinea(i, "Descartado", AGENTE, "No procede: " + motivo);
        CS.guardar(); CS.vistaGestion(id); CS.avisar(i.id + " se descartó y ya no se muestra en el mapa.", "ok"); $("t-gest").focus();
      });
    }

    $("form-estado").addEventListener("submit", (e) => {   // HU-43 y HU-44
      e.preventDefault();
      const nota = $("g-nota").value.trim(); let ok = true;
      ["err-derivar", "err-gnota"].forEach((x) => { $(x).hidden = true; });
      $("g-nota").removeAttribute("aria-invalid"); $("g-derivar").removeAttribute("aria-invalid");
      if (selEstado.value === "Derivado" && !$("g-derivar").value) {
        $("err-derivar").textContent = "Elige un responsable."; $("err-derivar").hidden = false; $("g-derivar").setAttribute("aria-invalid", "true"); ok = false;
      }
      if (!nota) { $("err-gnota").textContent = "Describe qué se hizo."; $("err-gnota").hidden = false; $("g-nota").setAttribute("aria-invalid", "true"); ok = false; }
      if (!ok) { (document.querySelector('#form-estado [aria-invalid="true"]') || $("g-nota")).focus(); return; }
      i.estado = selEstado.value;
      if (i.estado === "Derivado") i.responsable = $("g-derivar").value;
      CS.agregarLinea(i, i.estado, AGENTE, (i.estado === "Derivado" ? "Derivado a " + i.responsable + ". " : "") + nota);
      CS.guardar(); CS.vistaGestion(id);
      CS.avisar("Estado actualizado: " + i.estado + ".", "ok"); $("t-gest").focus();
    });

    $("form-cierre").addEventListener("submit", (e) => {   // HU-45
      e.preventDefault();
      const nota = $("c-nota").value.trim();
      if (!nota) { $("err-cnota").textContent = "Indica qué se hizo antes de cerrar."; $("err-cnota").hidden = false; $("c-nota").setAttribute("aria-invalid", "true"); $("c-nota").focus(); return; }
      cerrar(i, nota);
    });
  };

  function cerrar(i, nota) {
    i.estado = "Resuelto"; CS.agregarLinea(i, "Resuelto", AGENTE, nota);
    if (CS.estado.mis.includes(i.id) || CS.estado.votos[i.id]) {   // HU-34: aviso a quien reportó o confirmó
      CS.estado.avisos.unshift({ id: i.id, texto: "Tu reporte " + i.id + " (" + CS.TIPOS[i.tipo].nombre + ", " + i.ref + ") fue resuelto: " + nota, fecha: Date.now(), leido: false });
    }
    CS.guardar(); CS.actualizarAvisosNav();
    CS.vistaGestion(i.id);
    CS.avisar("Incidencia cerrada. Se notificó a " + i.conf + (i.conf === 1 ? " persona." : " personas."), "ok");
    $("t-gest").focus();
  }

  function fotoHTML(i) {
    return '<div class="det-foto">' + (i.foto ? '<img src="' + i.foto + '" alt="Foto adjunta al reporte de ' + CS.esc(CS.TIPOS[i.tipo].nombre.toLowerCase()) + ' en ' + CS.esc(i.ref) + '">' :
      '<span class="sin-foto">' + CS.icono(CS.TIPOS[i.tipo].icono, "ico-lg") + "<span>Sin fotografía</span></span>") + "</div>";
  }
  function datosHTML(i) {
    return '<ul class="datos">' +
      "<li>" + CS.icono("i-pin") + "<span>" + CS.esc(i.ref) + "</span></li>" +
      "<li>" + CS.icono("i-clock") + "<span>" + CS.hora(i.fecha) + " (" + CS.hace(i.fecha) + ")</span></li>" +
      (i.personas ? "<li>" + CS.icono("i-users") + "<span>Afecta a: " + CS.esc(i.personas.toLowerCase()) + "</span></li>" : "") +
      "<li>" + CS.icono("i-user") + "<span>Reportado " + CS.esc(i.linea[0].quien) + " · " + i.conf + (i.conf === 1 ? " confirmación" : " confirmaciones") + "</span></li>" +
      (i.desc ? "<li>" + CS.icono("i-info") + "<span>" + CS.esc(i.desc) + "</span></li>" : "") + "</ul>";
  }
  CS.fotoHTML = fotoHTML; CS.datosHTML = datosHTML;

  /* ---------- Relevo de turno ---------- */
  function pintarRelevo() {
    const n = CS.estado.notas;
    const ultima = n[0];
    $("relevo-nota").innerHTML = '<h2>Nota del turno anterior</h2><p>' + CS.esc(ultima.texto) + '</p><p class="texto-sec">' + CS.esc(ultima.autor) + " · " + CS.hora(ultima.fecha) + "</p>";
    const act = CS.ordenar(CS.activas(), "prioridad");
    $("relevo-n").textContent = act.length;
    $("relevo-lista").innerHTML = act.map((i) => {
      const ul = i.linea[i.linea.length - 1];
      return '<li><a class="item-inc" href="#gestion/' + i.id + '"><span class="item-ico sev-' + i.sev + '">' + CS.icono(CS.TIPOS[i.tipo].icono) + "</span>" +
        '<p class="item-t">' + CS.esc(CS.TIPOS[i.tipo].nombre) + " · " + i.id + '</p><p class="item-sub">' + CS.esc(i.ref) + " · " + CS.hace(i.fecha) +
        '</p><span class="item-meta">' + CS.badgeEstado(i.estado, i.responsable) + "<span>Última nota: " + CS.esc(ul.nota || "pendiente de verificar") + "</span></span></a></li>";
    }).join("");
    $("notas-lista").innerHTML = n.slice(1).map((x) => '<li><p class="texto-sec">' + CS.hora(x.fecha) + " · " + CS.esc(x.autor) + "</p><p>" + CS.esc(x.texto) + "</p></li>").join("");
    $("relevo-estado").textContent = CS.estado.relevoRecibido ? "Relevo recibido por J. Cortés (" + CS.hora(CS.estado.relevoFecha || Date.now()) + "). Ya estás a cargo de estas incidencias." : "";
    $("btn-relevo").disabled = !!CS.estado.relevoRecibido;
  }

  CS.vistaRelevo = function () {
    if (!listoRelevo) {
      listoRelevo = true;
      $("btn-relevo").addEventListener("click", () => {
        CS.estado.relevoRecibido = true; CS.estado.relevoFecha = Date.now(); CS.guardar(); pintarRelevo();
        CS.avisar("Relevo recibido. Tienes " + CS.activas().length + " incidencias activas a tu cargo.", "ok");
      });
      $("nota-texto").addEventListener("input", (e) => { $("nota-cuenta").textContent = (300 - e.target.value.length) + " caracteres restantes"; });
      $("form-nota").addEventListener("submit", (e) => {
        e.preventDefault();
        const t = $("nota-texto").value.trim();
        if (!t) { $("err-nota").textContent = "Escribe la nota antes de guardarla."; $("err-nota").hidden = false; $("nota-texto").setAttribute("aria-invalid", "true"); $("nota-texto").focus(); return; }
        $("err-nota").hidden = true; $("nota-texto").removeAttribute("aria-invalid");
        CS.estado.notas.splice(1, 0, { autor: "J. Cortés", turno: "turno noche", texto: t, fecha: Date.now() });
        CS.guardar(); $("nota-texto").value = ""; $("nota-cuenta").textContent = "300 caracteres restantes";
        pintarRelevo(); CS.avisar("Nota guardada para el siguiente turno.", "ok");
      });
    }
    pintarRelevo();
  };
})();
