/* Changelog propio de esta demo, con la misma mecánica del marco (design-demo-framework/scripts/cambio.mjs)
   pero independiente: guarda en cambios.json y regenera CHANGELOG.md y shared/cambios.data.js
   (el pie de la demo lee ese archivo, así se ve también abriendo por file://).
   Uso: node scripts/cambio.mjs [rompe|nuevo|ajuste|arreglo "texto" [--app id] [--ambito demo|documentacion] [--detalle "…"] [--ver ruta] [--doc ruta.md] [--donde "Menú › Pantalla"] [--commit h1,h2] | enlazar <version> <hash> | cerrar [--version X.Y.Z] | quitar <n>] */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const archivo = join(raiz, "cambios.json"), md = join(raiz, "CHANGELOG.md"), datos = join(raiz, "shared", "cambios.data.js");
const TIPOS = { rompe: "mayor", nuevo: "menor", ajuste: "parche", arreglo: "parche" };
const ETIQUETA = { rompe: "Rompe", nuevo: "Nuevo", ajuste: "Ajuste", arreglo: "Arreglo" };
const INICIAL = "0.1.0";
const REPO = "https://github.com/naowee-tech/design-demo-ivc-svn";
const PAGES = "https://naowee-tech.github.io/design-demo-ivc-svn/";
const AMBITOS = { demo: "Demo", documentacion: "Documentación" };
const ambitoDe = (x) => x.ambito || (/^(entrega|docs|manuales)$/.test(x.app || "") ? "documentacion" : "demo");
const fail = (m) => { console.error(m); process.exit(1); };
const hoy = () => new Date().toLocaleDateString("sv-SE");
const partes = (v) => String(v).split(".").map(Number);
const mayorQue = (a, b) => { const x = partes(a), y = partes(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

const c = existsSync(archivo) ? JSON.parse(readFileSync(archivo, "utf8")) : {};
c.repo = REPO;
c.pendiente = c.pendiente || []; c.versiones = c.versiones || [];
const actual = () => (c.versiones[0] || {}).version || "";
function siguiente() {
  const v = actual(); if (!v) return INICIAL;
  const [M, m, p] = partes(v), n = c.pendiente.map((x) => TIPOS[x.tipo]);
  if (n.includes("mayor")) return M + 1 + ".0.0";
  if (n.includes("menor")) return M + "." + (m + 1) + ".0";
  return M + "." + m + "." + (p + 1);
}
const todos = () => c.pendiente.concat(...c.versiones.map((v) => v.cambios));
const siguienteId = () => "CH-" + String(Math.max(0, ...todos().map((x) => Number((x.id || "").slice(3)) || 0)) + 1).padStart(3, "0");
const enlaces = (x) => { const cs = x.commits || []; return cs.length === 1 ? "[ver el código en GitHub](" + REPO + "/commit/" + cs[0] + ")" : "código en GitHub: " + cs.map((h, i) => "[parte " + (i + 1) + "](" + REPO + "/commit/" + h + ")").join(", "); };
const rangoUrl = (v, i) => { if (!v.hasta) return ""; const d = (c.versiones[i + 1] || {}).hasta; return d ? REPO + "/compare/" + d + "..." + v.hasta : REPO + "/commits/" + v.hasta; };
const linea = (x) => "- " + (x.id ? "`" + x.id + "` " : "") + "**" + ETIQUETA[x.tipo] + "**: " + x.texto + (x.detalle ? " — " + x.detalle : "") + " _(" + (x.fecha || "") + ")_" + (x.doc ? " · [.md de contexto](" + REPO + "/blob/main/" + x.doc + ")" : "") + (x.ver ? " · [abrir en la demo](" + PAGES + x.ver + ")" : "") + (x.commits ? " · " + enlaces(x) : "");
const grupos = (cs) => Object.keys(AMBITOS).map((k) => { const l = cs.filter((x) => ambitoDe(x) === k); return l.length ? "### " + AMBITOS[k] + "\n\n" + l.map(linea).join("\n") + "\n" : ""; }).filter(Boolean).join("\n");
function guardar() {
  writeFileSync(archivo, JSON.stringify(c, null, 2) + "\n");
  let t = "# Changelog · IVC-SVN\n\nGenerado desde `cambios.json` con `node scripts/cambio.mjs`; no se edita a mano.\n";
  if (c.pendiente.length) t += "\n## Sin versión\n\n" + grupos(c.pendiente);
  c.versiones.forEach((v, i) => { t += "\n## v" + v.version + " · " + v.fecha + (rangoUrl(v, i) ? " · [ver en GitHub](" + rangoUrl(v, i) + ")" : "") + "\n\n" + grupos(v.cambios); });
  writeFileSync(md, t);
  writeFileSync(datos, "/* Generado por scripts/cambio.mjs; no se edita a mano. */\nwindow.IVC_CAMBIOS = " + JSON.stringify(c) + ";\n");
}

const args = process.argv.slice(2), [cmd, texto] = args;
const val = (k) => { const i = args.indexOf(k); return i > -1 ? args[i + 1] : ""; };
if (TIPOS[cmd]) {
  const t = String(texto || "").trim();
  if (!t || t.startsWith("--")) fail('Falta el texto: node scripts/cambio.mjs ' + cmd + ' "qué cambió"');
  const app = val("--app");
  if (c.pendiente.some((x) => x.texto === t)) console.log("Ya estaba anotado.");
  else { c.pendiente.push({ id: siguienteId(), tipo: cmd, texto: t, fecha: hoy(), ...(app ? { app } : {}), ...(val("--ambito") ? { ambito: val("--ambito") } : {}), ...(val("--detalle") ? { detalle: val("--detalle") } : {}), ...(val("--ver") ? { ver: val("--ver") } : {}), ...(val("--doc") ? { doc: val("--doc") } : {}), ...(val("--donde") ? { donde: val("--donde") } : {}), ...(val("--commit") ? { commits: val("--commit").split(",") } : {}) }); guardar(); }
} else if (cmd === "enlazar") { // enlazar <version> <hasta>: último commit de la versión (el rango sale del anterior)
  const v = c.versiones.find((x) => x.version === texto);
  if (!v || !args[2]) fail("Uso: enlazar <version> <hash-final>");
  v.hasta = args[2]; guardar();
} else if (cmd === "regenerar") {
  guardar();
} else if (cmd === "quitar") {
  const n = Number(texto);
  if (!(n >= 1 && n <= c.pendiente.length)) fail("Número fuera de rango: hay " + c.pendiente.length + " pendientes.");
  c.pendiente.splice(n - 1, 1); guardar();
} else if (cmd === "cerrar") {
  if (!c.pendiente.length) fail("No hay cambios pendientes que cerrar.");
  const v = val("--version") || siguiente(), min = siguiente();
  if (!/^\d+\.\d+\.\d+$/.test(v)) fail("Versión inválida «" + v + "»: usa X.Y.Z.");
  if (v !== min && !mayorQue(v, min)) fail("Con estos cambios la versión mínima es " + min + ", no " + v + ".");
  c.versiones.unshift({ version: v, fecha: hoy(), cambios: c.pendiente });
  c.pendiente = []; guardar(); console.log("→ v" + v);
} else if (cmd) fail("Comando desconocido «" + cmd + "». Tipos: " + Object.keys(TIPOS).join(", ") + " · o cerrar, quitar, enlazar, regenerar.");

console.log("IVC-SVN · v" + (actual() || "— (sin versión)") + (c.pendiente.length ? " · al cerrar: v" + siguiente() : ""));
if (!existsSync(datos)) guardar();
c.pendiente.forEach((x, i) => console.log("  " + (i + 1) + ". [" + x.tipo + "] " + x.texto + (x.app ? " · " + x.app : "") + " · " + x.fecha));
