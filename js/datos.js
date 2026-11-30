/* CalleSegura · datos de demostración
   Coordenadas tomadas de OpenStreetMap alrededor del campus UPC Monterrico (Santiago de Surco, Lima).
   Las incidencias son ficticias y sirven para probar la landing. */
window.CS = window.CS || {};

CS.CAMPUS = { lat: -12.10425, lng: -76.96300, nombre: "Campus UPC Monterrico" };

CS.TIPOS = {
  cierre:     { nombre: "Cierre u obra",              icono: "i-ban" },
  iluminacion:{ nombre: "Poca iluminación",           icono: "i-bulb", deNoche: true },
  vereda:     { nombre: "Vereda dañada o buzón abierto", icono: "i-info", deNoche: true },
  cruce:      { nombre: "Cruce sin semáforo",         icono: "i-traffic", deNoche: true },
  ciclovia:   { nombre: "Ciclovía obstruida",         icono: "i-bike" },
  vehiculo:   { nombre: "Vehículo mal estacionado",   icono: "i-car" },
  accidente:  { nombre: "Accidente",                  icono: "i-alert" },
  otro:       { nombre: "Otro",                       icono: "i-plus" }
};

CS.SEVERIDAD = {
  alta:  { nombre: "Alta",  forma: "triángulo", detalle: "Puede causar una caída o un atropello", peso: 3 },
  media: { nombre: "Media", forma: "rombo",     detalle: "Obliga a desviarse o ir con cuidado",  peso: 2 },
  baja:  { nombre: "Baja",  forma: "círculo",   detalle: "Molesta, pero no causa daño",          peso: 1 }
};

CS.ESTADOS = ["Reportado", "Verificado", "En atención", "Derivado", "Resuelto"];

CS.RESPONSABLES = [
  "Mantenimiento del campus",
  "Seguridad del campus",
  "Municipalidad de Santiago de Surco · Alumbrado público",
  "Municipalidad de Santiago de Surco · Obras y tránsito"
];

/* Puntos de referencia: sirven para elegir la ubicación sin usar el mapa (teclado) y para buscar. */
CS.REFERENCIAS = [
  { nombre: "Puerta principal (Av. Primavera)",          lat: -12.10372, lng: -76.96322 },
  { nombre: "Puerta 2 (acceso peatonal)",                lat: -12.10462, lng: -76.96255 },
  { nombre: "Puerta 3 (Jr. Alonso de Molina)",           lat: -12.10528, lng: -76.96338 },
  { nombre: "Óvalo Los Delfines",                        lat: -12.10500, lng: -76.96540 },
  { nombre: "Paradero del Óvalo Los Delfines",           lat: -12.10488, lng: -76.96560 },
  { nombre: "Av. Primavera, altura del puente",          lat: -12.10590, lng: -76.96665 },
  { nombre: "Av. Primavera con Av. Nicolás Rodrigo",     lat: -12.10300, lng: -76.96292 },
  { nombre: "Paradero de Av. Nicolás Rodrigo",           lat: -12.10180, lng: -76.96410 },
  { nombre: "Calle La Pérgola, camino a la cochera",     lat: -12.10400, lng: -76.96440 },
  { nombre: "Pasaje Tundras",                            lat: -12.10509, lng: -76.96261 },
  { nombre: "Calle La Malva",                            lat: -12.10392, lng: -76.96630 },
  { nombre: "Jr. Alonso de Molina, cuadra 3",            lat: -12.10612, lng: -76.96471 }
];

/* Capas del mapa (HU-11 y HU-12) */
CS.SEMAFOROS = [
  { nombre: "Av. Primavera con Av. Nicolás Rodrigo", lat: -12.10300, lng: -76.96292 },
  { nombre: "Av. Primavera, frente a la puerta principal", lat: -12.10392, lng: -76.96370 },
  { nombre: "Av. Primavera, altura del puente", lat: -12.10612, lng: -76.96700 }
];
CS.CICLOVIAS = [
  { nombre: "Ciclovía de Av. Primavera", puntos: [[-12.10643,-76.96739],[-12.10520,-76.96560],[-12.10400,-76.96394],[-12.10305,-76.96297]] },
  { nombre: "Ciclovía de Av. Nicolás Rodrigo", puntos: [[-12.10087,-76.96483],[-12.10264,-76.96305],[-12.10375,-76.96231]] }
];
CS.TRAMOS_OSCUROS = [
  { nombre: "Calle La Pérgola", puntos: [[-12.10380,-76.96462],[-12.10400,-76.96440],[-12.10419,-76.96426],[-12.10442,-76.96402]] },
  { nombre: "Pasaje Tundras", puntos: [[-12.10530,-76.96250],[-12.10509,-76.96261],[-12.10470,-76.96280]] },
  { nombre: "Jr. Alonso de Molina, cuadra 3", puntos: [[-12.10612,-76.96471],[-12.10565,-76.96405],[-12.10519,-76.96341]] }
];

/* Rutas al campus (HU-25 y HU-26). Cada origen tiene dos recorridos posibles. */
CS.ORIGENES = [
  { id: "ovalo", nombre: "Paradero del Óvalo Los Delfines", lat: -12.10488, lng: -76.96560,
    rutas: [
      { id: "A", via: [[-12.10460,-76.96500],[-12.10419,-76.96426],[-12.10395,-76.96375]] },
      { id: "B", via: [[-12.10612,-76.96471],[-12.10565,-76.96405],[-12.10519,-76.96341]] }
    ] },
  { id: "rodrigo", nombre: "Paradero de Av. Nicolás Rodrigo", lat: -12.10180, lng: -76.96410,
    rutas: [
      { id: "A", via: [[-12.10264,-76.96305],[-12.10300,-76.96292]] },
      { id: "B", via: [[-12.10230,-76.96470],[-12.10330,-76.96470],[-12.10400,-76.96440],[-12.10395,-76.96375]] }
    ] }
];
CS.DESTINOS = [
  { id: "p1", nombre: "Puerta principal (Av. Primavera)", lat: -12.10372, lng: -76.96322 },
  { id: "p3", nombre: "Puerta 3 (Jr. Alonso de Molina)", lat: -12.10528, lng: -76.96338 }
];

/* Incidencias semilla. "min" = minutos transcurridos desde el reporte. */
CS.SEMILLA = [
  { id: "CS-2026-0147", tipo: "cierre", sev: "alta", estado: "Reportado", ref: "Av. Primavera, altura del puente",
    lat: -12.10590, lng: -76.96665, min: 40, conf: 8, personas: "Varias personas",
    desc: "Cerraron la mitad de la vereda por una obra y hay que bajar a la pista para pasar.",
    linea: [{ estado: "Reportado", min: 40, quien: "por un estudiante", nota: "" }] },
  { id: "CS-2026-0148", tipo: "iluminacion", sev: "alta", estado: "Verificado", ref: "Calle La Pérgola, camino a la cochera",
    lat: -12.10400, lng: -76.96440, min: 25, conf: 5, personas: "Varias personas",
    desc: "Los árboles tapan la luminaria y no se ve el desnivel de la vereda.",
    linea: [{ estado: "Reportado", min: 25, quien: "por un estudiante", nota: "" },
            { estado: "Verificado", min: 8, quien: "J. Cortés, agente de seguridad", nota: "Se comprobó en el lugar. Luminaria tapada por árboles." }] },
  { id: "CS-2026-0150", tipo: "iluminacion", sev: "media", estado: "Reportado", ref: "Calle La Pérgola, frente al n.° 120",
    lat: -12.10411, lng: -76.96431, min: 10, conf: 1, personas: "Solo yo",
    desc: "Está muy oscuro al salir de la cochera.",
    linea: [{ estado: "Reportado", min: 10, quien: "por un docente", nota: "" }] },
  { id: "CS-2026-0139", tipo: "cruce", sev: "media", estado: "En atención", ref: "Óvalo Los Delfines",
    lat: -12.10500, lng: -76.96540, min: 120, conf: 6, personas: "Varias personas",
    desc: "Los autos no ceden el paso en el óvalo y no hay semáforo peatonal.",
    linea: [{ estado: "Reportado", min: 120, quien: "por un estudiante", nota: "" },
            { estado: "Verificado", min: 95, quien: "M. Quispe, agente de seguridad", nota: "Tránsito intenso a la salida de clases." },
            { estado: "En atención", min: 60, quien: "M. Quispe, agente de seguridad", nota: "Se pidió apoyo para ordenar el paso." }] },
  { id: "CS-2026-0142", tipo: "vehiculo", sev: "media", estado: "Verificado", ref: "Esquina de la entrada principal",
    lat: -12.10350, lng: -76.96338, min: 1380, conf: 2, personas: "Varias personas", yaNoEsta: 3,
    desc: "Una camioneta estacionada sobre el cruce peatonal obliga a rodearla por la pista.",
    linea: [{ estado: "Reportado", min: 1380, quien: "por un docente", nota: "" },
            { estado: "Verificado", min: 1320, quien: "M. Quispe, agente de seguridad", nota: "Se habló con el conductor." }] },
  { id: "CS-2026-0135", tipo: "ciclovia", sev: "baja", estado: "Reportado", ref: "Ciclovía de Av. Nicolás Rodrigo",
    lat: -12.10190, lng: -76.96398, min: 1500, conf: 1, personas: "Solo yo",
    desc: "Hay bolsas de desmonte sobre la ciclovía.",
    linea: [{ estado: "Reportado", min: 1500, quien: "por un estudiante", nota: "" }] },
  { id: "CS-2026-0144", tipo: "vereda", sev: "media", estado: "Derivado", ref: "Vereda frente a la puerta 3",
    lat: -12.10540, lng: -76.96352, min: 1100, conf: 3, personas: "Varias personas", responsable: "Municipalidad de Santiago de Surco · Obras y tránsito",
    desc: "Buzón sin tapa a un lado de la vereda.",
    linea: [{ estado: "Reportado", min: 1100, quien: "por un estudiante", nota: "" },
            { estado: "Verificado", min: 1060, quien: "J. Cortés, agente de seguridad", nota: "Se señalizó con un cono." },
            { estado: "Derivado", min: 1000, quien: "J. Cortés, agente de seguridad", nota: "Derivado a la municipalidad." }] },
  { id: "CS-2026-0131", tipo: "vereda", sev: "baja", estado: "Resuelto", ref: "Pasaje Tundras",
    lat: -12.10509, lng: -76.96261, min: 4300, conf: 2, personas: "Solo yo",
    desc: "Losa levantada en el pasaje.",
    linea: [{ estado: "Reportado", min: 4300, quien: "por ti", nota: "" },
            { estado: "Verificado", min: 4200, quien: "M. Quispe, agente de seguridad", nota: "" },
            { estado: "Resuelto", min: 180, quien: "Mantenimiento del campus", nota: "Se reparó la losa." }] },
  { id: "CS-2026-0126", tipo: "vehiculo", sev: "media", estado: "Resuelto", ref: "Calle La Malva",
    lat: -12.10392, lng: -76.96630, min: 13000, conf: 4, personas: "Varias personas",
    desc: "Autos estacionados en doble fila.",
    linea: [{ estado: "Reportado", min: 13000, quien: "por un docente", nota: "" },
            { estado: "Resuelto", min: 12000, quien: "Seguridad del campus", nota: "Se retiraron los vehículos." }] }
];

CS.MIS_SEMILLA = ["CS-2026-0131"];

CS.NOTAS_RELEVO = [
  { autor: "M. Quispe", turno: "turno tarde", min: 50, texto: "Hoy hubo más salida de lo habitual por exámenes. La camioneta de la esquina de la entrada principal parece que ya se retiró; falta que alguien lo confirme." },
  { autor: "J. Cortés", turno: "turno noche", min: 1090, texto: "Quedó sin luz el tramo de la cochera; ya está reportado." },
  { autor: "M. Quispe", turno: "turno tarde", min: 1440, texto: "Vereda de la puerta 3 derivada a la municipalidad." }
];
