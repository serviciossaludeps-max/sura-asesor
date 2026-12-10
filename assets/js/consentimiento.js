/*  Registro de autorizaciones de tratamiento de datos · Servicios Seguros
 *  Guarda en Firestore (colección autorizaciones_datos): nombre, formulario, fecha y hora de la
 *  autorización, versión de la política y datos técnicos del navegador.
 *  Si el registro NO se puede guardar, el formulario NO se envía (fail-closed).
 */
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDQEMeKa8yGsdvyW3qoC9w1ITMCzNN0TTI",
  authDomain: "sura-asesor.firebaseapp.com",
  projectId: "sura-asesor",
  storageBucket: "sura-asesor.firebasestorage.app",
  messagingSenderId: "910746092866",
  appId: "1:910746092866:web:ae7bd2b56615b2779d74db"
};

const VERSION_POLITICA = "Política de tratamiento de datos web · diciembre 2026 · v1";
const FORMULARIOS = ["contacto_portada", "planes_lead_wa", "planes_lead_crm", "planes_producto_wa",
                     "planes_producto_crm", "cotizador", "empresa_lead"];
const TIMEOUT_MS = 10000;

const marcas = {};   // id de casilla -> fecha/hora (ISO) de la última marcación
let db = null;

function getDb() {
  if (!db) {
    const app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
    db = getFirestore(app);
  }
  return db;
}

function conTiempo(promesa) {
  return Promise.race([
    promesa,
    new Promise((_, rej) => setTimeout(() => rej(new Error("tiempo agotado")), TIMEOUT_MS))
  ]);
}

/** Registra la autorización. Devuelve true solo si quedó guardada en Firestore. */
async function registrar(checkboxId, nombreId, formulario) {
  const cb = document.getElementById(checkboxId);
  const nEl = document.getElementById(nombreId);
  const nombre = nEl ? nEl.value.trim() : "";
  if (!FORMULARIOS.includes(formulario)) { alert("No pudimos registrar tu autorización. Intenta de nuevo."); return false; }
  if (!cb || !cb.checked) { alert("Debes aceptar la Política de Tratamiento de Datos para continuar."); return false; }
  if (nombre.length < 2 || nombre.length > 120) { alert("Por favor ingresa tu nombre para registrar la autorización."); return false; }

  const ahora = new Date();
  const marcado = marcas[checkboxId] || null;
  const registro = {
    nombre: nombre,
    formulario: formulario,
    pagina: (location.pathname.split("/").pop() || "index.html"),
    version_politica: VERSION_POLITICA,
    aceptado: true,
    fecha_hora_autorizacion: marcado || ahora.toISOString(),
    marcado_en_cliente: marcado,
    registrado_en: serverTimestamp(),
    user_agent: navigator.userAgent.slice(0, 200)
  };

  try {
    await conTiempo(addDoc(collection(getDb(), "autorizaciones_datos"), registro));
  } catch (e) {
    console.error("[consentimiento] no se pudo registrar:", e && e.message);
    alert("No pudimos registrar tu autorización. Revisa tu conexión e inténtalo de nuevo. " +
          "También puedes escribirnos a fran.viloria@asesorsura.com.");
    return false;
  }
  return true;
}

function marcarCasilla(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("change", () => { marcas[id] = el.checked ? new Date().toISOString() : null; });
}

window.SSConsent = { registrar: registrar, marcar: marcarCasilla };
document.querySelectorAll("[data-consent-check]").forEach(el => marcarCasilla(el.id));
