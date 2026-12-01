/* CalleSegura · reportar un peligro (HU-17 a HU-24) */
(function () {
  const MAX_FOTO = 5 * 1024 * 1024;
  const RADIO_DUP = 50; // metros: mismo tipo a menos de 50 m se considera posible duplicado (HU-22)
  let mapa, marca, listo = false, refAuto = "";
  const r = { pos: null, foto: null, dup: null, decisionDup: null };

  const $ = (id) => document.getElementById(id);

  function opcionesHTML() {
    $("rep-tipos").innerHTML = Object.keys(CS.TIPOS).map((k) =>
      '<label class="opcion"><input type="radio" name="tipo" value="' + k + '"><span class="caja">' +
      CS.icono(CS.TIPOS[k].icono) + CS.esc(CS.TIPOS[k].nombre) + "</span></label>").join("");
    $("rep-sev").innerHTML = ["baja", "media", "alta"].map((k) =>
      '<label class="opcion"><input type="radio" name="sev" value="' + k + '"><span class="caja"><span>' +
      CS.SEVERIDAD[k].nombre + "<small>" + CS.SEVERIDAD[k].detalle + "</small></span></span></label>").join("");
    $("lista-ref").innerHTML = CS.REFERENCIAS.map((x) => '<option value="' + CS.esc(x.nombre) + '">').join("");
  }

  function fijar(lat, lng, origen) {
    r.pos = { lat: lat, lng: lng };
    if (marca) marca.setLatLng([lat, lng]);
    else marca = L.marker([lat, lng], { icon: CS.iconoInc("alta"), draggable: true, title: "Lugar del peligro" })
      .addTo(mapa).on("dragend", (e) => { const p = e.target.getLatLng(); fijar(p.lat, p.lng, "mapa"); });
    mapa.setView([lat, lng], Math.max(mapa.getZoom(), 17));
    const cerca = CS.REFERENCIAS.map((x) => ({ x: x, d: CS.distancia(r.pos, x) })).sort((a, b) => a.d - b.d)[0];
    if (origen === "ref") refAuto = "";
    else if (!$("rep-ref").value || $("rep-ref").value === refAuto) { // solo se reemplaza lo que se completó solo
      refAuto = cerca && cerca.d < 120 ? cerca.x.nombre : "";
      $("rep-ref").value = refAuto;
    }
    $("ubic-estado").textContent = "Lugar marcado" + (cerca ? " cerca de " + cerca.x.nombre : "") + ".";
    limpiarError("ubic");
    revisarDuplicado();
  }

  function tipoSel() { const x = document.querySelector('input[name="tipo"]:checked'); return x ? x.value : ""; }
  function sevSel() { const x = document.querySelector('input[name="sev"]:checked'); return x ? x.value : ""; }

  /* HU-22: aviso de posible duplicado */
  function revisarDuplicado() {
    const tipo = tipoSel();
    r.dup = null; r.decisionDup = null;
    if (r.pos && tipo) {
      const cand = CS.activas().filter((i) => i.tipo === tipo)
        .map((i) => ({ i: i, d: CS.distancia(r.pos, i) })).filter((x) => x.d < RADIO_DUP).sort((a, b) => a.d - b.d)[0];
      if (cand) r.dup = cand;
    }
    const hay = !!r.dup;
    $("dup-aviso").hidden = !hay; $("dup-acciones").hidden = !hay; $("err-dup").hidden = true;
    if (hay) {
      $("dup-texto").textContent = "«" + CS.TIPOS[r.dup.i.tipo].nombre + "», a " + Math.round(r.dup.d) + " m, enviado " + CS.hace(r.dup.i.fecha) +
        " (" + r.dup.i.id + "). ¿Es el mismo peligro?";
      CS.avisar("Ya hay un reporte similar a " + Math.round(r.dup.d) + " metros. Indica si es el mismo.");
    }
  }

  function error(campo, texto) {
    const p = $("err-" + campo); p.textContent = texto; p.hidden = false;
    const ctrl = { ubic: "rep-ref", tipo: null, sev: null, foto: "rep-foto", dup: null, desc: "rep-desc" }[campo];
    if (ctrl) $(ctrl).setAttribute("aria-invalid", "true");
  }
  function limpiarError(campo) {
    const p = $("err-" + campo); if (p) p.hidden = true;
    const ctrl = { ubic: "rep-ref", foto: "rep-foto", desc: "rep-desc" }[campo];
    if (ctrl) $(ctrl).removeAttribute("aria-invalid");
  }

  /* HU-19: foto JPG o PNG de hasta 5 MB, con vista previa */
  function leerFoto(file) {
    limpiarError("foto"); r.foto = null; $("foto-prev").hidden = true;
    if (!file) return;
    if (!/^image\/(jpeg|png)$/.test(file.type)) { error("foto", "Adjunta una imagen JPG o PNG. El archivo elegido no es una imagen admitida."); $("rep-foto").value = ""; return; }
    if (file.size > MAX_FOTO) { error("foto", "Adjunta una imagen JPG o PNG de hasta 5 MB. La foto elegida pesa más."); $("rep-foto").value = ""; return; }
    const lector = new FileReader();
    lector.onload = () => {
      const img = new Image();
      img.onload = () => { // se reduce para que quepa en el almacenamiento del navegador
        const c = document.createElement("canvas"); const k = Math.min(1, 640 / img.width);
        c.width = img.width * k; c.height = img.height * k;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        r.foto = c.toDataURL("image/jpeg", .7);
        $("foto-prev").innerHTML = '<img src="' + r.foto + '" alt="Vista previa de la foto adjunta"><span>' + CS.esc(file.name) +
          '</span><button type="button" class="btn btn-texto" id="quitar-foto">Quitar foto</button>';
        $("foto-prev").hidden = false;
        $("quitar-foto").onclick = () => { r.foto = null; $("rep-foto").value = ""; $("foto-prev").hidden = true; $("rep-foto").focus(); };
      };
      img.onerror = () => { error("foto", "No se pudo abrir la imagen. Prueba con otra foto JPG o PNG."); $("rep-foto").value = ""; };
      img.src = lector.result;
    };
    lector.readAsDataURL(file);
  }

  function referenciaEscrita() {
    const v = $("rep-ref").value.trim().toLowerCase();
    if (!v) return null;
    return CS.REFERENCIAS.find((x) => x.nombre.toLowerCase() === v) || null;
  }

  /* HU-23: validación con mensajes claros */
  function validar() {
    const errores = [];
    if (!r.pos) {
      const ref = referenciaEscrita();
      if (ref) fijar(ref.lat, ref.lng, "ref");
    }
    if (!r.pos) { error("ubic", "Marca dónde está el peligro: toca el mapa, usa tu ubicación o elige una referencia de la lista."); errores.push(["rep-ref", "Falta indicar dónde está el peligro."]); }
    if (!tipoSel()) { error("tipo", "Elige el tipo de peligro."); errores.push(["paso-tipo", "Falta el tipo de peligro."]); }
    if (!sevSel()) { error("sev", "Indica qué tan peligroso es."); errores.push(["paso-sev", "Falta la severidad."]); }
    if (tipoSel() === "otro" && !$("rep-desc").value.trim()) {
      error("desc", "Describe el peligro: es obligatorio cuando eliges «Otro».");
      errores.push(["rep-desc", "Falta la descripción del peligro."]);
    }
    if (r.dup && !r.decisionDup) { error("dup", "Indica si es el mismo peligro o uno distinto."); errores.push(["dup-mismo", "Hay un reporte similar: indica si es el mismo."]); }
    const caja = $("rep-errores");
    if (errores.length) {
      caja.innerHTML = '<p class="alerta-t">Revisa ' + (errores.length === 1 ? "un dato" : errores.length + " datos") + " antes de enviar:</p><ul>" +
        errores.map((e) => '<li><a href="#' + e[0] + '" data-foco="' + e[0] + '">' + e[1] + "</a></li>").join("") + "</ul>";
      caja.hidden = false; caja.focus();
      return false;
    }
    caja.hidden = true;
    return true;
  }

  function enviar(e) {
    e.preventDefault();
    if (!validar()) return;
    const st = CS.estado;
    const id = "CS-2026-" + String(st.correlativo++).padStart(4, "0");
    const ref = $("rep-ref").value.trim() || "Punto marcado en el mapa";
    const inc = {
      id: id, tipo: tipoSel(), sev: sevSel(), estado: "Reportado", ref: ref, lat: r.pos.lat, lng: r.pos.lng,
      fecha: Date.now(), conf: 1, yaNoEsta: 0, personas: $("rep-personas").value, desc: $("rep-desc").value.trim(),
      foto: r.foto, responsable: "", linea: [{ estado: "Reportado", fecha: Date.now(), quien: "por ti", nota: "" }]
    };
    st.incidencias.push(inc);
    st.mis.unshift(id);
    CS.guardar();
    reiniciar();
    $("env-codigo").textContent = id;
    $("env-ver").setAttribute("href", "#incidencia/" + id);
    location.hash = "#enviado";
  }

  function reiniciar() {
    $("form-reporte").reset();
    r.pos = null; r.foto = null; r.dup = null; r.decisionDup = null; refAuto = "";
    if (marca) { marca.remove(); marca = null; }
    $("foto-prev").hidden = true; $("dup-aviso").hidden = true; $("dup-acciones").hidden = true; $("rep-errores").hidden = true;
    ["ubic", "tipo", "sev", "foto", "dup", "desc"].forEach(limpiarError);
    $("desc-oblig").textContent = "(opcional)";
    $("ubic-estado").textContent = ""; $("desc-cuenta").textContent = "200 caracteres restantes";
  }

  CS.vistaReportar = function () {
    if (!listo) {
      listo = true;
      opcionesHTML();
      mapa = CS.crearMapa("mapa-rep", { zoom: 17, rueda: false });
      mapa.on("click", (e) => fijar(e.latlng.lat, e.latlng.lng, "mapa"));
      $("btn-ubicacion").addEventListener("click", () => {
        if (!navigator.geolocation) { error("ubic", "Marca el punto en el mapa: tu navegador no permite usar la ubicación. También puedes elegir una referencia."); return; }
        $("ubic-estado").textContent = "Buscando tu ubicación…";
        let respondio = false;
        const sinRespuesta = () => { if (respondio) return; respondio = true; $("ubic-estado").textContent = ""; error("ubic", "Marca el punto en el mapa: no se pudo usar tu ubicación. También puedes elegir una referencia."); };
        const limite = setTimeout(sinRespuesta, 10000); // por si el permiso queda sin responder
        navigator.geolocation.getCurrentPosition((p) => {
          if (respondio) return; respondio = true; clearTimeout(limite);
          const pos = { lat: p.coords.latitude, lng: p.coords.longitude };
          if (CS.distancia(pos, CS.CAMPUS) > 1500) {
            $("ubic-estado").textContent = "";
            error("ubic", "Estás a más de 1,5 km del campus. Marca el lugar en el mapa o elige una referencia.");
          } else fijar(pos.lat, pos.lng, "gps");
        }, () => { clearTimeout(limite); sinRespuesta(); },
        { enableHighAccuracy: true, timeout: 8000 });
      });
      $("rep-ref").addEventListener("change", () => { const ref = referenciaEscrita(); if (ref) fijar(ref.lat, ref.lng, "ref"); });
      $("rep-tipos").addEventListener("change", () => {
        limpiarError("tipo"); revisarDuplicado();
        $("desc-oblig").textContent = tipoSel() === "otro" ? "(obligatoria)" : "(opcional)";
        if (tipoSel() !== "otro") limpiarError("desc");
      });
      $("rep-sev").addEventListener("change", () => limpiarError("sev"));
      $("rep-foto").addEventListener("change", (e) => leerFoto(e.target.files[0]));
      $("rep-desc").addEventListener("input", (e) => {
        const n = 200 - e.target.value.length;
        $("desc-cuenta").textContent = n + (n === 1 ? " carácter restante" : " caracteres restantes");
        if (e.target.value.trim()) limpiarError("desc");
      });
      $("dup-mismo").addEventListener("click", () => {
        const inc = r.dup.i;
        if (!CS.votoHoy(inc.id)) { inc.conf += 1; CS.estado.votos[inc.id] = { tipo: "sigue", dia: new Date().toDateString() }; }
        CS.guardar();
        reiniciar();
        CS.avisar("Gracias. Sumaste una confirmación al reporte " + inc.id + ".", "ok");
        location.hash = "#incidencia/" + inc.id;
      });
      $("dup-otro").addEventListener("click", () => {
        r.decisionDup = "otro"; $("dup-acciones").hidden = true; $("dup-aviso").hidden = true;
        CS.avisar("Entendido. Se enviará como un reporte nuevo.");
      });
      $("rep-errores").addEventListener("click", (e) => {
        const a = e.target.closest("[data-foco]"); if (!a) return;
        e.preventDefault();
        const el = $(a.dataset.foco);
        const foco = el.matches("fieldset") ? el.querySelector("input") : el;
        foco.focus();
      });
      $("form-reporte").addEventListener("submit", enviar);
    }
    setTimeout(() => mapa.invalidateSize(), 50);
  };
})();
