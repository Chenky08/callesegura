// Pruebas de aceptación de las 30 HU núcleo sobre la versión publicada en GitHub Pages.
// Cada caso corresponde a un escenario Gherkin de contenido/hu.py y se ejecuta en escritorio (1440 px) y móvil (375 px).
// Uso: node pruebas_aceptacion.mjs <ronda>   → escribe resultados_<ronda>.json y capturas en evidencias_<ronda>/
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import path from "node:path";
import os from "node:os";

const RONDA = process.argv[2] || "r1";
const SOLO = process.argv[3];
const PUERTO = Number(process.env.PUERTO || 9334);
const BASE = process.env.BASE || "https://chenky08.github.io/callesegura/";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const DIR = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, "$1");
const EVID = path.join(DIR, "evidencias_" + RONDA);
mkdirSync(EVID, { recursive: true });
const FOTO = path.join(DIR, "foto_2mb.jpg").replace(/\//g, "\\");
const PDF = path.join(DIR, "documento.pdf").replace(/\//g, "\\");
const VP = { escritorio: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }, movil: { width: 375, height: 812, deviceScaleFactor: 2, mobile: true } };

// Funciones auxiliares disponibles en cada prueba
const AUX = `
const W=ms=>new Promise(r=>setTimeout(r,ms));
const $=s=>document.querySelector(s); const $$=s=>[...document.querySelectorAll(s)];
const T=s=>(($(s)||{}).innerText||'').trim();
const vis=el=>!!el && !el.closest('[hidden]') && getComputedStyle(el).display!=='none' && el.getClientRects().length>0;
const go=async h=>{location.hash=h; await W(700);};
const btn=(txt,scope)=>[...(scope||document).querySelectorAll('button,a')].find(b=>b.innerText.trim().toLowerCase().startsWith(txt.toLowerCase()) && vis(b));
const pick=(n,v)=>{const i=$('input[name='+n+'][value='+v+']'); i.checked=true; i.dispatchEvent(new Event('change',{bubbles:true}));};
const setRef=v=>{const r=$('#rep-ref'); r.value=v; r.dispatchEvent(new Event('change',{bubbles:true}));};
const enviar=async()=>{$('#form-reporte button[type=submit]').click(); await W(600);};
const ids=sel=>$$(sel+' a.item-inc').map(a=>a.getAttribute('href').split('/')[1]);
const inc=id=>CS.estado.incidencias.find(i=>i.id===id);
const visTexto=t=>[...document.querySelectorAll('main *')].some(e=>vis(e) && e.children.length===0 && (e.innerText||'').includes(t));
const R=(ok,obtenido)=>({ok:!!ok, obtenido});
`;

const OP = "CS.estado.modo='operativo';";
// [id, HU, escenario, acción de prueba, resultado esperado, preparación del estado, ruta inicial, cuerpo de la prueba, opciones]
const P = [
  ["PA-01", "HU-01", "E1 Ingreso por primera vez", "Abrir la página de inicio", "Frase de valor y botones «Ver mapa» y «Reportar un peligro»", "", "#inicio",
    "const h=T('#t-inicio'); const a=btn('Ver mapa',$('#vista-inicio')), b=btn('Reportar un peligro',$('#vista-inicio')); return R(h && a && b, 'Se muestra «'+h+'»'+(a&&b?' con los botones «Ver mapa» y «Reportar un peligro»':' sin alguno de los botones'));"],
  ["PA-02", "HU-01", "E2 Ir al mapa desde el inicio", "Seleccionar «Ver mapa»", "Mapa de peligros centrado en el campus", "", "#inicio",
    "btn('Ver mapa',$('#vista-inicio')).click(); await W(1500); const m=$('#mapa-principal').getBoundingClientRect(), c=$('#mapa-principal .etq-campus'); const r=c&&c.getBoundingClientRect(); const dentro=r && r.left>=m.left && r.right<=m.right && r.top>=m.top && r.bottom<=m.bottom; return R(vis($('#vista-mapa')) && dentro, vis($('#vista-mapa'))?(dentro?'Se abre el mapa con el campus a la vista':'Se abre el mapa, pero el campus no está a la vista'):'No se abre el mapa');"],
  ["PA-03", "HU-02", "E1 Hay incidencias activas", "Abrir el inicio con incidencias activas", "Total de activas y las tres más recientes", "", "#inicio",
    "const n=CS.activas().length; const esperado=CS.activas().slice().sort((a,b)=>b.fecha-a.fecha).slice(0,3).map(i=>i.id); const vistos=ids('#resumen-lista'); const okN=T('#resumen-cuenta').includes(String(n)); const okL=JSON.stringify(vistos)===JSON.stringify(esperado); return R(okN&&okL, 'Muestra «'+T('#resumen-cuenta')+'» y '+vistos.length+' incidencias'+(okL?', las más recientes':' ordenadas por prioridad, no por las más recientes ('+vistos.join(', ')+')'));"],
  ["PA-04", "HU-02", "E2 No hay incidencias activas", "Abrir el inicio sin incidencias activas", "Mensaje «No hay incidencias activas en este momento»", "CS.estado.incidencias.forEach(i=>i.estado='Resuelto');", "#inicio",
    "const t=T('#resumen-lista'); return R(t.includes('No hay incidencias activas en este momento'), 'Se muestra «'+t+'»');"],
  ["PA-05", "HU-06", "E1 Mapa con incidencias", "Abrir el mapa de peligros", "Un marcador por cada incidencia vigente", "", "#mapa",
    "await W(800); const n=$$('#mapa-principal .leaflet-marker-icon.marcador').length, a=CS.activas().length; return R(n===a, n+' marcadores para '+a+' incidencias vigentes');"],
  ["PA-06", "HU-06", "E2 Seleccionar un marcador", "Seleccionar un marcador", "Resumen con tipo, lugar, antigüedad y «Ver detalle»", "", "#mapa",
    "await W(800); $('#mapa-principal .leaflet-marker-icon.marcador').click(); await W(500); const p=T('#mapa-principal .leaflet-popup-content'); const ok=/hace|ayer/.test(p) && /Ver detalle/.test(p) && Object.values(CS.TIPOS).some(t=>p.includes(t.nombre)); return R(ok, 'El resumen muestra: '+p.replace(/\\n+/g,' · '));"],
  ["PA-07", "HU-07", "E1 Aplicar un filtro", "Elegir solo «Poca iluminación»", "Solo incidencias de ese tipo", "", "#mapa",
    "$('[data-tipo=iluminacion]').click(); await W(500); const t=$$('#mapa-lista .item-t').map(e=>e.innerText.split(',')[0].trim()); const m=$$('#mapa-principal .leaflet-marker-icon.marcador').length; const ok=t.length>0 && t.every(x=>x.startsWith('Poca iluminación')) && m===t.length; return R(ok, t.length+' incidencias en la lista y '+m+' marcadores, todas de «Poca iluminación»');"],
  ["PA-08", "HU-07", "E2 Filtro sin resultados", "Elegir un tipo sin incidencias vigentes", "«No hay incidencias de este tipo» y «Quitar filtros»", "", "#mapa",
    "const tipos=Object.keys(CS.TIPOS).filter(k=>!CS.activas().some(i=>i.tipo===k)); const c=tipos.map(k=>$('[data-tipo='+k+']')).find(Boolean); if(!c) return R(false,'Los tipos sin incidencias no aparecen como filtro, así que el escenario no se puede ejecutar'); c.click(); await W(500); const t=T('#mapa-lista'); return R(t.includes('No hay incidencias de este tipo') && btn('Quitar filtros'), 'Se muestra «'+t+'»');"],
  ["PA-09", "HU-08", "E1 Ver incidencias de hoy", "Elegir la antigüedad «Hoy»", "Solo incidencias reportadas hoy", "", "#mapa",
    "const s=$('#filtro-edad'); const o=[...s.options].find(x=>/^hoy/i.test(x.text.trim())); if(!o) return R(false,'No existe la opción «Hoy»; las opciones son: '+[...s.options].map(x=>x.text).join(', ')); s.value=o.value; s.dispatchEvent(new Event('change')); await W(500); const v=ids('#mapa-lista'); const hoy=new Date().toDateString(); const ok=v.length>0 && v.every(id=>new Date(inc(id).fecha).toDateString()===hoy); return R(ok, v.length+' incidencias, todas reportadas hoy');"],
  ["PA-10", "HU-08", "E2 Incluir resueltas", "Activar el estado «Resuelto»", "También se muestran las resueltas, con estilo atenuado", "", "#mapa",
    "const s=$('#filtro-estado'); const ops=[...s.options]; const o=ops.find(x=>/resuelt/i.test(x.text)&&/activ|todo/i.test(x.text))||ops.find(x=>/resuelt/i.test(x.text)); s.value=o.value; s.dispatchEvent(new Event('change')); const e=$('#filtro-edad'); e.value=[...e.options].pop().value; e.dispatchEvent(new Event('change')); await W(500); const v=ids('#mapa-lista').map(inc); const res=v.filter(i=>i.estado==='Resuelto'), act=v.filter(i=>i.estado!=='Resuelto'); const at=$$('#mapa-lista a.item-inc').filter(a=>inc(a.getAttribute('href').split('/')[1]).estado==='Resuelto').every(a=>parseFloat(getComputedStyle(a).opacity)<1 || a.classList.contains('atenuada')); return R(res.length>0 && act.length>0 && at, 'Opción «'+o.text+'»: '+act.length+' activas y '+res.length+' resueltas'+(at?', resueltas atenuadas':', sin estilo atenuado'));"],
  ["PA-11", "HU-09", "E1 Cambiar a lista", "Seleccionar la vista «Lista»", "Mismas incidencias como lista ordenada por más recientes", "", "#mapa",
    "const tab=$$('.mapa-panel .tab').find(b=>/^Lista/.test(b.innerText)); tab.click(); await W(400); const v=ids('#mapa-lista').map(inc); const ok=v.length===CS.activas().length && v.every((x,k)=>k===0||v[k-1].fecha>=x.fecha); return R(ok, v.length+' incidencias'+(ok?' ordenadas de la más reciente a la más antigua':' ordenadas por prioridad'));"],
  ["PA-12", "HU-09", "E2 Ordenar por confirmaciones", "Elegir «Más confirmadas»", "Lista de mayor a menor número de confirmaciones", "", "#mapa",
    "$('[data-orden=confirmadas]').click(); await W(400); const c=ids('#mapa-lista').map(id=>inc(id).conf); const ok=c.every((x,k)=>k===0||c[k-1]>=x); return R(ok, 'Confirmaciones en orden: '+c.join(', '));"],
  ["PA-13", "HU-11", "E1 Activar capa de ciclovías", "Activar «Ciclovías»", "Tramos con ciclovía resaltados y en la leyenda", "", "#mapa",
    "const c=$('#capa-ciclovias'); c.checked=false; c.dispatchEvent(new Event('change')); c.checked=true; c.dispatchEvent(new Event('change')); await W(400); const n=$$('#mapa-principal path.leaflet-interactive').filter(p=>p.getAttribute('stroke')==='#15803D').length; return R(n>0 && vis($('.ley-cic')), n+' tramos de ciclovía en el mapa y la leyenda muestra «Ciclovía»');"],
  ["PA-14", "HU-11", "E2 Desactivar una capa", "Desactivar «Cruces con semáforo»", "Los cruces dejan de mostrarse y las incidencias siguen visibles", "", "#mapa",
    "const c=$('#capa-semaforos'); c.checked=true; c.dispatchEvent(new Event('change')); await W(300); const antes=$$('#mapa-principal path.leaflet-interactive').filter(p=>p.getAttribute('fill')==='#166534').length; c.checked=false; c.dispatchEvent(new Event('change')); await W(300); const desp=$$('#mapa-principal path.leaflet-interactive').filter(p=>p.getAttribute('fill')==='#166534').length; const m=$$('#mapa-principal .leaflet-marker-icon.marcador').length; return R(antes>0 && desp===0 && m===CS.activas().length, antes+' cruces antes y '+desp+' después; '+m+' incidencias siguen visibles');"],
  ["PA-15", "HU-12", "E1 Activar vista nocturna", "Activar «Vista nocturna»", "Tramos con poca iluminación y peligros que se agravan de noche resaltados", "", "#mapa",
    "const c=$('#capa-noche'); c.checked=true; c.dispatchEvent(new Event('change')); await W(500); const n=$$('#mapa-principal path.leaflet-interactive').filter(p=>p.getAttribute('stroke')==='#F59E0B').length; const dest=$$('#mapa-principal .leaflet-marker-icon.marcador.destacado').length; const osc=$('#mapa-principal').classList.contains('noche'); return R(osc && n>0 && dest>0, (osc?'El mapa pasa a modo nocturno, ':'')+n+' tramos con poca iluminación resaltados y '+dest+' incidencias que se agravan de noche destacadas');"],
  ["PA-16", "HU-12", "E2 Sugerencia por horario", "Abrir el mapa a las 7 p. m. (hora simulada)", "Sugerencia «Activar vista nocturna» que se puede aceptar o cerrar", "", "#mapa",
    "const b=$('#banner-noche'); const ac=btn('Activar vista nocturna'); const ce=b && [...b.querySelectorAll('button')].find(x=>/cerrar/i.test(x.innerText+' '+(x.getAttribute('aria-label')||''))); return R(vis(b) && ac && ce, vis(b)?('Se muestra la sugerencia con «Activar vista nocturna»'+(ce?' y la opción de cerrarla':', pero sin opción para cerrarla')):'No se muestra la sugerencia');", { hora: 19 }],
  ["PA-17", "HU-13", "E1 Abrir detalle con foto", "Abrir el detalle de una incidencia con fotografía", "Foto, tipo, ubicación, fecha y hora", "inc('CS-2026-0148').foto=(()=>{const c=document.createElement('canvas');c.width=60;c.height=40;c.getContext('2d').fillRect(0,0,60,40);return c.toDataURL('image/jpeg');})();", "#incidencia/CS-2026-0148",
    "const img=$('#inc-cuerpo .det-foto img'); const t=T('#inc-cuerpo'); const ok=img && img.alt && t.includes('Poca iluminación') && t.includes('Calle La Pérgola') && /(Hoy|Ayer), \\d/.test(t); return R(ok, (img?'Se muestra la foto con texto alternativo':'Sin foto')+', el tipo, la ubicación y la fecha y hora');"],
  ["PA-18", "HU-13", "E2 Abrir detalle sin foto", "Abrir el detalle de una incidencia sin fotografía", "Indicador «Sin fotografía» y el resto de datos", "", "#incidencia/CS-2026-0139",
    "const v=visTexto('Sin fotografía'); return R(v && T('#inc-cuerpo').includes('Óvalo Los Delfines'), v?'Se muestra «Sin fotografía» y los demás datos':'El espacio de la foto muestra un icono; el texto «Sin foto adjunta» solo existe para lectores de pantalla');"],
  ["PA-19", "HU-14", "E1 Incidencia en atención", "Abrir el detalle de una incidencia en atención", "Estado «En atención» y pasos anteriores con fechas", "", "#incidencia/CS-2026-0139",
    "const e=T('#inc-cuerpo .det-cab'); const pasos=$$('#inc-cuerpo .linea-t li').map(l=>l.querySelector('.lt-e').innerText+' ('+l.querySelector('.lt-m').innerText.split(' · ')[0]+')'); return R(e.includes('En atención') && pasos.length>=3, 'Estado «En atención» con '+pasos.length+' pasos: '+pasos.join(', '));"],
  ["PA-20", "HU-14", "E2 Incidencia derivada", "Abrir el detalle de una incidencia derivada", "«Derivado a» con el nombre del responsable", "", "#incidencia/CS-2026-0144",
    "const t=T('#inc-cuerpo'); const m=t.match(/Derivado a Municipalidad[^\\n]*/); return R(!!m, m?'Se muestra «'+m[0]+'»':'Se muestra el estado «Derivado» y el responsable por separado; no aparece «Derivado a» con su nombre');"],
  ["PA-21", "HU-15", "E1 Confirmar una incidencia", "Seleccionar «Sigue ahí»", "El contador aumenta en uno y aparece «Gracias por confirmar»", "", "#incidencia/CS-2026-0148",
    "const a=inc('CS-2026-0148').conf; btn('Sigue ahí').click(); await W(300); const d=inc('CS-2026-0148').conf; const msg=T('#aviso')+' '+T('#inc-cuerpo'); return R(d===a+1 && msg.includes('Gracias por confirmar'), 'Confirmaciones: '+a+' → '+d+'. Mensaje: «'+T('#aviso')+'»');"],
  ["PA-22", "HU-15", "E2 Confirmar dos veces el mismo día", "Volver a confirmar la misma incidencia", "Botón deshabilitado con «Ya confirmaste hoy»", "", "#incidencia/CS-2026-0148",
    "btn('Sigue ahí').click(); await W(300); await go('#mapa'); await go('#incidencia/CS-2026-0148'); const b=[...$$('#inc-cuerpo button')].find(x=>/Ya confirmaste hoy/.test(x.innerText)); return R(b && b.disabled, b?'El botón «Ya confirmaste hoy» está deshabilitado':'Los botones se ocultan y aparece «'+T('#voto-msg')+'»');"],
  ["PA-23", "HU-16", "E1 Indicar que ya no está", "Seleccionar «Ya no está»", "«Gracias, lo revisará el personal» y la incidencia queda marcada para verificación", "", "#incidencia/CS-2026-0148",
    "const a=inc('CS-2026-0148').yaNoEsta||0; btn('Ya no está').click(); await W(300); const d=inc('CS-2026-0148').yaNoEsta; const msg=T('#aviso')+' '+T('#inc-cuerpo'); return R(d===a+1 && msg.includes('Gracias, lo revisará el personal'), 'Marcas «Ya no está»: '+a+' → '+d+'. Mensaje: «'+T('#aviso')+'»');"],
  ["PA-24", "HU-16", "E2 Varias personas indican que ya no está", "Abrir el panel con una incidencia marcada tres veces", "Etiqueta «Posiblemente resuelta»", OP + "inc('CS-2026-0142').yaNoEsta=3;", "#panel",
    "const li=$$('#bandeja li').find(l=>l.innerText.includes('CS-2026-0142')); return R(li && li.innerText.includes('Posiblemente resuelta'), li?'CS-2026-0142 aparece con «'+(li.innerText.match(/Posiblemente resuelta[^\\n]*/)||['sin etiqueta'])[0]+'»':'No aparece la incidencia');"],
  ["PA-25", "HU-17", "E1 Usar mi ubicación", "Seleccionar «Usar mi ubicación» con permiso concedido (posición simulada junto a la Puerta 2)", "Marcador en la posición y calle de referencia", "", "#reportar",
    "$('#btn-ubicacion').click(); for(let k=0;k<24 && !$('#rep-ref').value;k++) await W(500); const m=$$('#mapa-rep .leaflet-marker-icon').length; return R(m>0 && $('#rep-ref').value, (m?'Se coloca el marcador':'No se coloca el marcador')+' y la referencia es «'+$('#rep-ref').value+'». '+T('#ubic-estado'));", { geo: true }],
  ["PA-26", "HU-17", "E2 Ubicación no permitida", "Seleccionar «Usar mi ubicación» sin permiso", "«Marca el punto en el mapa» y marcador manual", "", "#reportar",
    "$('#btn-ubicacion').click(); for(let k=0;k<24 && !T('#err-ubic');k++) await W(500); const e=T('#err-ubic'); const mp=$('#mapa-rep').getBoundingClientRect(); const ev={bubbles:true,clientX:mp.left+mp.width/2,clientY:mp.top+mp.height/2,button:0}; const el=$('#mapa-rep .leaflet-map-pane')||$('#mapa-rep'); el.dispatchEvent(new MouseEvent('mousedown',ev)); el.dispatchEvent(new MouseEvent('mouseup',ev)); el.dispatchEvent(new MouseEvent('click',ev)); await W(500); const m=$$('#mapa-rep .leaflet-marker-icon').length; return R(e.includes('Marca el punto en el mapa') && m>0, 'Mensaje: «'+e+'». '+(m?'Después se coloca el marcador tocando el mapa':'No se pudo colocar el marcador'));", { geo: false }],
  ["PA-27", "HU-18", "E1 Elegir un tipo", "Seleccionar «Poca iluminación»", "El tipo queda marcado como seleccionado", "", "#reportar",
    "pick('tipo','iluminacion'); await W(200); const c=$('input[name=tipo][value=iluminacion]'); const bg=getComputedStyle(c.nextElementSibling).backgroundColor; return R(c.checked && bg!=='rgb(255, 255, 255)', 'La opción queda seleccionada y resaltada ('+bg+')');"],
  ["PA-28", "HU-18", "E2 Elegir «Otro»", "Seleccionar «Otro» y enviar sin descripción", "La descripción se pide como obligatoria", "", "#reportar",
    "setRef('Puerta 2 (acceso peatonal)'); pick('tipo','otro'); pick('sev','media'); await W(200); await enviar(); const env=location.hash.startsWith('#enviado'); const t=T('#rep-errores'); return R(!env && /descri/i.test(t), env?'El reporte se envió sin descripción':'Se pide la descripción: «'+t.replace(/\\n+/g,' ')+'»');"],
  ["PA-29", "HU-19", "E1 Adjuntar foto válida", "Adjuntar una imagen JPG de 2,2 MB", "Vista previa y opción «Quitar»", "", "#reportar",
    "await W(1500); const img=$('#foto-prev img'); return R(img && vis(img) && btn('Quitar'), img?'Se muestra la vista previa y el botón «'+btn('Quitar').innerText+'»':'No hay vista previa. '+T('#err-foto'));", { archivo: "foto" }],
  ["PA-30", "HU-19", "E2 Archivo no admitido", "Adjuntar un archivo PDF", "«Adjunta una imagen JPG o PNG» y el archivo no se carga", "", "#reportar",
    "await W(800); const e=T('#err-foto'); return R(e.includes('Adjunta una imagen JPG o PNG') && !$('#foto-prev img'), 'Mensaje: «'+e+'»; no se carga el archivo');", { archivo: "pdf" }],
  ["PA-31", "HU-20", "E1 Elegir severidad alta", "Seleccionar la severidad «Alta»", "Descripción «Puede causar una caída o un atropello»", "", "#reportar",
    "pick('sev','alta'); await W(200); const c=$('input[name=sev][value=alta]').nextElementSibling.innerText; return R(c.includes('Puede causar una caída o un atropello'), 'La opción muestra «'+c.replace(/\\n+/g,': ')+'»');"],
  ["PA-32", "HU-20", "E2 Enviar sin severidad", "Completar ubicación y tipo y enviar sin severidad", "«Indica qué tan peligroso es» junto al campo", "", "#reportar",
    "setRef('Puerta 2 (acceso peatonal)'); pick('tipo','vereda'); await enviar(); const e=T('#err-sev'); return R(e.includes('Indica qué tan peligroso es') && location.hash==='#reportar', 'Mensaje junto al campo: «'+e+'»; no se envía');"],
  ["PA-33", "HU-22", "E1 Existe un reporte cercano", "Marcar un punto a menos de 50 m de una incidencia de «Poca iluminación» y elegir ese tipo", "«Ya hay un reporte similar aquí» con las dos opciones", "", "#reportar",
    "setRef('Calle La Pérgola, camino a la cochera'); pick('tipo','iluminacion'); await W(400); const a=$('#dup-aviso'); return R(vis(a) && T('#dup-aviso').includes('Ya hay un reporte similar aquí') && btn('Es el mismo') && btn('Es otro'), 'Aviso: «'+T('#dup-aviso').replace(/\\n+/g,' ')+'» con «Es el mismo, confirmar» y «Es otro, continuar»');"],
  ["PA-34", "HU-22", "E2 Confirmar el existente", "Seleccionar «Es el mismo, confirmar»", "Se suma la confirmación y no se crea otra incidencia", "", "#reportar",
    "setRef('Calle La Pérgola, camino a la cochera'); pick('tipo','iluminacion'); await W(400); const n=CS.estado.incidencias.length, c=inc('CS-2026-0148').conf; btn('Es el mismo').click(); await W(600); return R(CS.estado.incidencias.length===n && inc('CS-2026-0148').conf===c+1, 'Confirmaciones de CS-2026-0148: '+c+' → '+inc('CS-2026-0148').conf+'; total de incidencias sin cambios ('+n+')');"],
  ["PA-35", "HU-23", "E1 Enviar con campos faltantes", "Enviar sin indicar la ubicación", "«Marca dónde está el peligro» junto al mapa y no se envía", "", "#reportar",
    "pick('tipo','vereda'); pick('sev','media'); await enviar(); const e=T('#err-ubic'); return R(e.includes('Marca dónde está el peligro') && location.hash==='#reportar', 'Mensaje: «'+e+'»; '+(location.hash==='#reportar'?'no se envía':'se envió'));"],
  ["PA-36", "HU-23", "E2 Corregir un error", "Completar la ubicación después del error", "El mensaje de error desaparece", "", "#reportar",
    "await enviar(); const antes=vis($('#err-ubic')); setRef('Puerta 2 (acceso peatonal)'); await W(400); const desp=vis($('#err-ubic')); return R(antes && !desp, (antes?'El error aparece':'No aparece el error')+' y '+(desp?'sigue visible':'desaparece al completar la ubicación'));"],
  ["PA-37", "HU-24", "E1 Envío correcto", "Completar los campos obligatorios y enviar", "«Reporte enviado» con código de seguimiento", "", "#reportar",
    "setRef('Puerta 2 (acceso peatonal)'); pick('tipo','vereda'); pick('sev','alta'); await enviar(); const c=T('#env-codigo'); return R(T('#t-env')==='Reporte enviado' && /^CS-\\d{4}-\\d{4}$/.test(c), 'Se muestra «'+T('#t-env')+'» con el código '+c);"],
  ["PA-38", "HU-24", "E2 Ver el reporte enviado", "Seleccionar «Ver mi reporte»", "Detalle del reporte con estado «Reportado»", "", "#reportar",
    "setRef('Puerta 2 (acceso peatonal)'); pick('tipo','vereda'); pick('sev','alta'); await enviar(); const c=T('#env-codigo'); btn('Ver mi reporte').click(); await W(700); return R(location.hash.includes(c) && T('#inc-cuerpo .det-cab').includes('Reportado'), 'Se abre '+location.hash+' con estado «'+(T('#inc-cuerpo .det-cab').match(/Reportado/)||['?'])[0]+'»');"],
  ["PA-39", "HU-25", "E1 Comparar rutas", "Elegir un punto de partida y un acceso", "Dos rutas con distancia, tiempo e incidencias", "", "#rutas",
    "await W(800); const s=$('#ruta-desde'); s.value='rodrigo'; s.dispatchEvent(new Event('change')); await W(500); const r=$$('#rutas-res .ruta').map(x=>x.innerText.split('\\n').filter(Boolean).filter(l=>l.trim()!=='●').join(' ').replace(/(Elegir esta ruta|Ruta elegida)$/,'').trim()); return R(r.length===2 && r.every(x=>/\\d+ m · \\d+ min/.test(x)), r.join(' | '));"],
  ["PA-40", "HU-25", "E2 Rutas sin incidencias", "Comparar rutas sin incidencias vigentes", "«Sin incidencias reportadas» en ambas y se destaca la más corta", "CS.estado.incidencias.forEach(i=>i.estado='Resuelto');", "#rutas",
    "await W(800); const r=$$('#rutas-res .ruta'); const sin=r.filter(x=>x.innerText.includes('Sin incidencias reportadas')).length; const corta=T('#rutas-res').includes('Más corta'); return R(sin===2 && corta, sin+' rutas muestran «Sin incidencias reportadas» a la vista'+(corta?' y una se marca como «Más corta»':''));"],
  ["PA-41", "HU-26", "E1 Ver incidencias de una ruta", "Desplegar «Ver incidencias» en una ruta", "Lista de incidencias de esa ruta", "", "#rutas",
    "await W(800); const s=$$('#rutas-res summary')[0]; const lab=s?s.innerText:''; s && s.click(); await W(300); const li=$$('#rutas-res .ruta')[0].querySelectorAll('.ruta-razones li'); return R(/incidencias/i.test(lab) && li.length>0, 'El desplegable se llama «'+lab+'» y muestra '+li.length+' elementos');"],
  ["PA-42", "HU-26", "E2 Abrir una incidencia de la ruta", "Seleccionar una incidencia de la lista de la ruta", "Se abre su detalle", "", "#rutas",
    "await W(800); $$('#rutas-res details')[0].open=true; const a=$('#rutas-res .ruta-razones a'); if(!a) return R(false,'Las incidencias de la ruta son texto y no se pueden abrir'); a.click(); await W(700); return R(location.hash.startsWith('#incidencia/'), 'Se abre '+location.hash);"],
  ["PA-43", "HU-33", "E1 Tengo reportes enviados", "Abrir «Mis reportes» con reportes enviados", "Cada reporte con su estado actual", "", "#mis-reportes",
    "const l=$$('#mis-lista a.item-inc').map(a=>a.querySelector('.item-t').innerText.split(',')[0]+' ('+a.querySelector('.badge').innerText.trim()+')'); return R(l.length===CS.estado.mis.length && l.length>0, l.join(', '));"],
  ["PA-44", "HU-33", "E2 Aún no tengo reportes", "Abrir «Mis reportes» sin reportes", "«Aún no has reportado» y «Reportar un peligro»", "CS.estado.mis=[]; CS.estado.avisos=[];", "#mis-reportes",
    "const t=T('#mis-lista'); return R(t.includes('Aún no has reportado') && btn('Reportar un peligro',$('#mis-lista')), 'Se muestra «'+t+'»');"],
  ["PA-45", "HU-34", "E1 Reporte resuelto", "Abrir la plataforma con un reporte propio cerrado", "Aviso de reporte resuelto con la nota de cierre", "", "#inicio",
    "const punto=vis($('#nav-avisos')); await go('#mis-reportes'); const t=T('#mis-avisos'); return R(punto && /Tu reporte .* fue resuelto/.test(t) && t.includes('losa'), (punto?'La navegación marca un aviso nuevo. ':'')+'Aviso: «'+t.split('\\n').filter(Boolean).slice(0,2).join(' ')+'»');"],
  ["PA-46", "HU-34", "E2 Abrir el reporte desde el aviso", "Seleccionar el aviso de reporte resuelto", "Detalle con estado «Resuelto»", "", "#mis-reportes",
    "const a=$('#mis-avisos a'); if(!a) return R(false,'El aviso solo tiene el botón «Entendido»; no lleva al reporte'); a.click(); await W(700); return R(T('#inc-cuerpo .det-cab').includes('Resuelto'), 'Se abre '+location.hash+' con estado «Resuelto»');"],
  ["PA-47", "HU-36", "E1 Abrir la bandeja", "Abrir el panel como personal operativo", "Todas las incidencias activas en una sola lista", OP, "#panel",
    "const n=$$('#bandeja .band-item').length; return R(n===CS.activas().length, n+' incidencias activas en la bandeja ('+CS.activas().length+' en total)');"],
  ["PA-48", "HU-36", "E2 Acceso sin permiso", "Intentar abrir el panel desde la vista de la comunidad", "«Esta sección es solo para personal operativo»", "", "#panel",
    "const t=T('#vista-restringido'); return R(vis($('#vista-restringido')) && t.includes('Esta sección es solo para personal operativo') && !vis($('#vista-panel')), 'Se muestra «'+t.split('\\n')[0]+'» y no se muestra el panel');"],
  ["PA-49", "HU-37", "E1 Orden por prioridad", "Abrir la bandeja con incidencias de distinta severidad", "Las de severidad alta primero", OP, "#panel",
    "const s=$$('#bandeja .band-item > .badge').map(b=>b.innerText.trim()); const p={Alta:3,Media:2,Baja:1}; const ok=s.every((x,k)=>k===0||p[s[k-1]]>=p[x]); return R(ok, 'Orden de severidad: '+s.join(', '));"],
  ["PA-50", "HU-37", "E2 Empate en severidad", "Ver la bandeja en orden de prioridad con dos incidencias altas", "Primero la que tiene más confirmaciones", OP, "#panel",
    "const altas=$$('#bandeja .band-item').filter(l=>l.innerText.startsWith('Alta')).map(l=>{const m=l.innerText.match(/(CS-\\d{4}-\\d{4})/)[1]; return m+' ('+inc(m).conf+')';}); const c=altas.map(x=>+x.match(/\\((\\d+)\\)/)[1]); return R(altas.length>=2 && c.every((x,k)=>k===0||c[k-1]>=x), 'Altas en orden: '+altas.join(', '));"],
  ["PA-51", "HU-41", "E1 Verificar con nota", "Marcar como verificada una incidencia reportada, con nota", "Pasa a «Verificado» con el nombre y la hora", OP, "#gestion/CS-2026-0147",
    "$('#ver-nota').value='Se comprobó la obra en el lugar.'; btn('Marcar como verificada').click(); await W(500); const u=$$('#gest-cuerpo .linea-t li').pop().innerText.replace(/\\n+/g,' · '); return R(T('#gest-cuerpo .det-cab').includes('Verificado') && /J\\. Cortés/.test(u) && /\\d:\\d\\d/.test(u), 'Último paso: '+u);"],
  ["PA-52", "HU-41", "E2 Descartar una incidencia", "Seleccionar «No procede» con el motivo", "Pasa a «Descartado» y deja de mostrarse en el mapa", OP, "#gestion/CS-2026-0147",
    "$('#ver-nota').value='No se encontró el peligro en el lugar.'; btn('No procede').click(); await W(500); const e=inc('CS-2026-0147').estado; await go('#mapa'); await W(800); const enMapa=ids('#mapa-lista').includes('CS-2026-0147'); return R(e==='Descartado' && !enMapa, 'Estado resultante: «'+e+'»; '+(enMapa?'sigue en el mapa':'ya no aparece en el mapa'));"],
  ["PA-53", "HU-43", "E1 Derivar a la municipalidad", "Derivar una incidencia verificada a la municipalidad con nota", "«Derivado a Municipalidad» con la fecha", OP, "#gestion/CS-2026-0148",
    "const s=$('#g-estado'); s.value='Derivado'; s.dispatchEvent(new Event('change')); $('#g-derivar').value='Municipalidad de Santiago de Surco · Alumbrado público'; $('#g-nota').value='Se pidió revisar la luminaria.'; $('#form-estado button[type=submit]').click(); await W(500); const t=T('#gest-cuerpo'); const m=t.match(/Derivado a Municipalidad[^\\n]*/); const u=$$('#gest-cuerpo .linea-t li').pop().innerText.replace(/\\n+/g,' · '); return R(m && /(Hoy|Ayer), \\d/.test(u), 'Se muestra «'+(m?m[0]:'sin texto')+'»; último paso: '+u);"],
  ["PA-54", "HU-43", "E2 Derivar sin responsable", "Guardar la derivación sin elegir responsable", "«Elige un responsable»", OP, "#gestion/CS-2026-0148",
    "const s=$('#g-estado'); s.value='Derivado'; s.dispatchEvent(new Event('change')); $('#g-derivar').value=''; $('#g-nota').value='Prueba'; $('#form-estado button[type=submit]').click(); await W(300); const e=T('#err-derivar'); return R(e.includes('Elige un responsable') && inc('CS-2026-0148').estado!=='Derivado', 'Mensaje: «'+e+'»; no se guarda');"],
  ["PA-55", "HU-44", "E1 Pasar a «En atención»", "Cambiar a «En atención» con nota", "La línea de tiempo muestra el cambio con nombre y hora", OP, "#gestion/CS-2026-0148",
    "const s=$('#g-estado'); s.value='En atención'; s.dispatchEvent(new Event('change')); $('#g-nota').value='Mantenimiento en camino.'; $('#form-estado button[type=submit]').click(); await W(500); const u=$$('#gest-cuerpo .linea-t li').pop().innerText.replace(/\\n+/g,' · '); return R(/^En atención/.test(u) && /J\\. Cortés/.test(u) && /\\d:\\d\\d/.test(u), 'Último paso: '+u);"],
  ["PA-56", "HU-44", "E2 Cambio sin nota", "Guardar un cambio de estado sin nota", "«Describe qué se hizo»", OP, "#gestion/CS-2026-0148",
    "const s=$('#g-estado'); s.value='En atención'; s.dispatchEvent(new Event('change')); $('#g-nota').value=''; $('#form-estado button[type=submit]').click(); await W(300); const e=T('#err-gnota'); return R(e.includes('Describe qué se hizo') && inc('CS-2026-0148').estado==='Verificado', 'Mensaje: «'+e+'»; el estado no cambia');"],
  ["PA-57", "HU-45", "E1 Cerrar con nota", "Cerrar una incidencia en atención indicando qué se hizo", "Pasa a «Resuelto» y se notifica a quienes la reportaron", OP + "CS.estado.mis.push('CS-2026-0139');", "#gestion/CS-2026-0139",
    "$('#c-nota').value='Se instaló un paso peatonal temporal.'; $('#form-cierre button[type=submit]').click(); await W(400); const av=T('#aviso'); const n=CS.estado.avisos.some(a=>a.id==='CS-2026-0139'); return R(inc('CS-2026-0139').estado==='Resuelto' && n, 'Estado «'+inc('CS-2026-0139').estado+'». '+av+(n?' Se crea el aviso en «Mis reportes» de quien reportó.':''));"],
  ["PA-58", "HU-45", "E2 Reabrir una incidencia", "Seleccionar «Reabrir» en una incidencia cerrada", "Vuelve a «En atención» y se registra en la línea de tiempo", OP, "#gestion/CS-2026-0131",
    "const b=btn('Reabrir'); if(!b) return R(false,'La incidencia cerrada no tiene la opción «Reabrir»'); const n=$('#r-nota'); if(n) n.value='Una vecina indicó que la losa se volvió a levantar.'; b.click(); await W(500); const u=$$('#gest-cuerpo .linea-t li').pop().innerText.replace(/\\n+/g,' · '); return R(inc('CS-2026-0131').estado==='En atención' && /^En atención/.test(u), 'Estado «'+inc('CS-2026-0131').estado+'»; último paso: '+u);"],
  ["PA-59", "HU-46", "E1 Iniciar turno con pendientes", "Abrir «Relevo de turno»", "Reportes activos con su última nota", OP, "#relevo",
    "const l=$$('#relevo-lista a.item-inc'); const ok=l.length===CS.activas().length && l.every(a=>/Última nota/.test(a.innerText)); return R(ok, l.length+' reportes activos, cada uno con su última nota');"],
  ["PA-60", "HU-46", "E2 Confirmar el relevo", "Seleccionar «Relevo recibido»", "Se registra el nombre y la hora de recepción", OP, "#relevo",
    "btn('Relevo recibido').click(); await W(400); const t=T('#relevo-estado'); return R(/J\\. Cortés/.test(t) && /\\d:\\d\\d/.test(t), 'Mensaje: «'+t+'»');"],
];

const perfil = path.join(os.tmpdir(), "cs-pa-" + Date.now());
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let k = 0; k < 40 && !ws; k++) {
  try { const l = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json(); const p = l.find((t) => t.type === "page"); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); }
  catch { await dormir(250); }
}
await new Promise((r) => ws.addEventListener("open", r));
let n = 0; const pend = new Map(); const ev = [];
ws.addEventListener("message", (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  else if (d.method) {
    ev.push(d.method);
    // un diálogo nativo (alert/confirm) bloquea la página: se acepta para que la prueba continúe
    if (d.method === "Page.javascriptDialogOpening") ws.send(JSON.stringify({ id: ++n, method: "Page.handleJavaScriptDialog", params: { accept: true } }));
  }
});
// cada orden al navegador tiene un tiempo límite, para que una página colgada no detenga toda la ronda
const cdp = (method, params = {}, ms = 45000) => new Promise((r) => {
  const id = ++n;
  const t = setTimeout(() => { pend.delete(id); r({ error: { message: `Sin respuesta de ${method} en ${ms / 1000} s` } }); }, ms);
  pend.set(id, (d) => { clearTimeout(t); r(d); });
  ws.send(JSON.stringify({ id, method, params }));
});
const evalua = async (js) => {
  const r = await cdp("Runtime.evaluate", { expression: `(async()=>{${AUX}${js}})()`, awaitPromise: true, returnByValue: true });
  if (r.error || !r.result) return { ok: false, obtenido: "Error al ejecutar la prueba: " + (r.error?.message || "sin resultado") };
  if (r.result.exceptionDetails) return { ok: false, obtenido: "Error al ejecutar la prueba: " + (r.result.exceptionDetails.exception?.description || "").split("\n")[0] };
  return r.result.result.value;
};
async function cargar(url) { ev.length = 0; await cdp("Page.navigate", { url }); for (let k = 0; k < 80 && !ev.includes("Page.loadEventFired"); k++) await dormir(150); }

await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("DOM.enable");
const salida = [];
let r = 0, scriptHora = null;
for (const [id, hu, esc, accion, esperado, prep, ruta, cuerpo, opc = {}] of P) {
  if (SOLO && !SOLO.split(",").includes(id)) continue;
  const fila = { id, hu, escenario: esc, accion, esperado, resultados: {} };
  for (const [nombre, vp] of Object.entries(VP)) {
    await cdp("Emulation.setDeviceMetricsOverride", vp);
    if (scriptHora) { await cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier: scriptHora }); scriptHora = null; }
    if (opc.hora) scriptHora = (await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `Date.prototype.getHours=function(){return ${opc.hora};};` })).result?.identifier;
    await cdp("Browser.resetPermissions");
    await cdp("Emulation.clearGeolocationOverride");
    if (opc.geo === false) {
      await cdp("Browser.setPermission", { origin: new URL(BASE).origin, permission: { name: "geolocation" }, setting: "denied" });
    }
    if (opc.geo === true) {
      await cdp("Browser.grantPermissions", { origin: new URL(BASE).origin, permissions: ["geolocation"] });
      await cdp("Emulation.setGeolocationOverride", { latitude: -12.10465, longitude: -76.96258, accuracy: 10 });
    }
    await cargar(BASE + "?pa=" + (++r));
    await evalua("localStorage.clear(); CS.restablecer(); " + prep + " CS.guardar();");
    await cargar(BASE + "?pa=" + (++r) + ruta);
    await dormir(1200);
    if (opc.archivo) {
      const doc = await cdp("DOM.getDocument", { depth: -1 });
      const q = await cdp("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: "#rep-foto" });
      await cdp("DOM.setFileInputFiles", { nodeId: q.result.nodeId, files: [opc.archivo === "foto" ? FOTO : PDF] });
    }
    const res = await evalua(cuerpo);
    await dormir(200);
    const shot = await cdp("Page.captureScreenshot", { format: "jpeg", quality: 70 });
    if (shot.result) writeFileSync(path.join(EVID, `${id}_${nombre}.jpg`), Buffer.from(shot.result.data, "base64"));
    fila.resultados[nombre] = res;
  }
  fila.estado = Object.values(fila.resultados).every((x) => x && x.ok) ? "Cumple" : "No cumple";
  salida.push(fila);
  console.log(id, hu, fila.estado, "|", fila.resultados.escritorio?.obtenido);
  guardar(); // resultados parciales después de cada caso
}
function guardar() { writeFileSync(path.join(DIR, `resultados_${RONDA}.json`), JSON.stringify({ ronda: RONDA, fecha: new Date().toISOString(), url: BASE, pruebas: salida }, null, 1)); }
guardar();
ws.close(); edge.kill(); await dormir(400);
try { rmSync(perfil, { recursive: true, force: true }); } catch {}
