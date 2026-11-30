// Auditoría de accesibilidad con axe-core sobre la versión publicada (WCAG 2.0, 2.1 y 2.2, niveles A y AA).
// Uso: node auditoria_axe.mjs   → escribe axe_resultados.json
import { spawn } from "node:child_process";
import { writeFileSync, rmSync } from "node:fs";
import path from "node:path";
import os from "node:os";

const BASE = process.env.BASE || "https://chenky08.github.io/callesegura/";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const DIR = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, "$1");
const PUERTO = 9345;
const VISTAS = [["Inicio", "#inicio", ""], ["Mapa", "#mapa", ""], ["Detalle", "#incidencia/CS-2026-0148", ""], ["Reportar", "#reportar", ""],
  ["Reportar con errores", "#reportar", "document.querySelector('#form-reporte button[type=submit]').click();"],
  ["Rutas", "#rutas", ""], ["Mis reportes", "#mis-reportes", ""],
  ["Panel", "#panel", "OP"], ["Gestión", "#gestion/CS-2026-0147", "OP"], ["Relevo", "#relevo", "OP"]];
const VP = { escritorio: { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }, movil: { width: 375, height: 812, deviceScaleFactor: 2, mobile: true } };

const perfil = path.join(os.tmpdir(), "cs-axe-" + Date.now());
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let k = 0; k < 40 && !ws; k++) {
  try { const l = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json(); const p = l.find((t) => t.type === "page"); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); }
  catch { await dormir(250); }
}
await new Promise((r) => ws.addEventListener("open", r));
let n = 0; const pend = new Map(); const ev = [];
ws.addEventListener("message", (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } else if (d.method) ev.push(d.method); });
const cdp = (method, params = {}) => new Promise((r) => { const id = ++n; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const evalua = async (js) => (await cdp("Runtime.evaluate", { expression: `(async()=>{${js}})()`, awaitPromise: true, returnByValue: true })).result.result?.value;
async function cargar(url) { ev.length = 0; await cdp("Page.navigate", { url }); for (let k = 0; k < 80 && !ev.includes("Page.loadEventFired"); k++) await dormir(150); }

await cdp("Page.enable"); await cdp("Runtime.enable");
const salida = []; let r = 0;
for (const [vp, metr] of Object.entries(VP)) {
  await cdp("Emulation.setDeviceMetricsOverride", metr);
  for (const [nombre, ruta, prep] of VISTAS) {
    await cargar(BASE + "?ax=" + (++r));
    await evalua(`localStorage.clear(); CS.restablecer(); ${prep === "OP" ? "CS.estado.modo='operativo';" : ""} CS.guardar();`);
    await cargar(BASE + "?ax=" + (++r) + ruta);
    await dormir(1800);
    if (prep && prep !== "OP") { await evalua(prep); await dormir(500); }
    const res = await evalua(`await new Promise((ok,ko)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';s.onload=ok;s.onerror=ko;document.head.appendChild(s);});
      const x=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
      return {violaciones:x.violations.map(v=>({id:v.id,impacto:v.impact,nodos:v.nodes.length,ejemplo:v.nodes[0]&&v.nodes[0].target.join(' ')})), aprobadas:x.passes.length, incompletas:x.incomplete.length};`);
    salida.push({ vista: nombre, dispositivo: vp, ...res });
    console.log(vp, nombre, JSON.stringify(res.violaciones), "reglas aprobadas:", res.aprobadas);
  }
}
writeFileSync(path.join(DIR, "axe_resultados.json"), JSON.stringify({ fecha: new Date().toISOString(), url: BASE, version_axe: "4.10.2", resultados: salida }, null, 1));
ws.close(); edge.kill(); await dormir(400);
try { rmSync(perfil, { recursive: true, force: true }); } catch {}
