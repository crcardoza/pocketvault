const $ = (id) => document.getElementById(id);
const key = "pocketvault";
const host = /(^|\.)carlosrcardoza\.uk$/.test(location.hostname);
function preference() {
  return host
    ? document.cookie.split("; ").includes("cc_lang=es")
    : localStorage.getItem("cc_lang") === "es";
}
let es = preference();
const t = (en, sp) => (es ? sp : en);
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const money = (n) =>
  new Intl.NumberFormat(es ? "es-US" : "en-US", {
    style: "currency",
    currency: "USD",
  }).format(n / 100);
const btn = (action, label, value = "", alt = false) =>
  `<button type="button" data-action="${action}" data-id="${esc(value)}" class="${alt ? "alt" : ""}">${label}</button>`;
const notice = (text) => ($("notice").textContent = text);
function show() {
  document.documentElement.lang = es ? "es" : "en";
  $("lang").textContent = t("Español", "English");
  $("tag").textContent = t("File storage", "Archivos");
  $("intro").textContent = t(
    "Upload, retrieve and remove small temporary files.",
    "Sube, recupera y elimina archivos temporales pequeños.",
  );
  $("note").textContent = t(
    "Portfolio demo · Use fictional data only.",
    "Demo del portafolio · Usa solo datos ficticios.",
  );
  notice("");
  const files = [...document.querySelectorAll("input[type=file]")].map(
    (el) => el.files,
  );
  const drafts = [...document.querySelectorAll("input,select")]
    .filter((e) => e.id && e.type !== "file")
    .map((e) => [e.id, e.value]);
  render();
  document.querySelectorAll("input[type=file]").forEach((el, i) => {
    if (files[i]) el.files = files[i];
  });
  for (const [id, value] of drafts) if ($(id)) $(id).value = value;
}
$("lang").onclick = () => {
  es = !es;
  const lang = t("en", "es");
  if (host)
    document.cookie =
      "cc_lang=" +
      lang +
      "; Domain=carlosrcardoza.uk; Path=/; Max-Age=31536000; Secure; SameSite=Lax";
  else localStorage.setItem("cc_lang", lang);
  show();
};
window.addEventListener("focus", () => {
  if (es !== preference()) {
    es = preference();
    show();
  }
});
function failure() {
  notice(
    t(
      "Could not complete this action. Check inputs or try again later.",
      "No se pudo completar la acción. Revisa los datos o vuelve a intentarlo.",
    ),
  );
}
$("stage").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action]");
  if (!b) return;
  notice("");
  try {
    await action(b.dataset.action, b.dataset.id);
  } catch {
    failure();
  }
});
$("stage").addEventListener("submit", async (e) => {
  e.preventDefault();
  notice("");
  const b = e.target.querySelector("button:not([type=button])");
  if (b) b.disabled = true;
  try {
    await action(e.target.dataset.form, new FormData(e.target));
  } catch {
    failure();
  } finally {
    if (b) b.disabled = false;
  }
});
async function api(token, method = "GET", value, offset = 0) {
  const response = await fetch("events", {
    method,
    headers: { "X-Room": token, "X-Offset": String(offset) },
    body: JSON.stringify(value),
  });
  if (!response.ok) throw Error("Room unavailable");
  const body = await response.text();
  return body
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}
const token = (sessionStorage[key] ||= crypto.randomUUID());
let file;
let loading = true;
async function refresh() {
  loading = true;
  render();
  try {
    await loadWorkspace();
  } finally {
    loading = false;
    render();
  }
}
async function loadWorkspace() {
  [file] = await api(token);
}
function render() {
  if (loading) {
    $("stage").textContent = t("Loading workspace…", "Cargando espacio de trabajo…");
    return;
  }
  $("stage").innerHTML =
    `<section><h2>${t("Temporary storage", "Almacenamiento temporal")}</h2><p>${t("One file per tab, up to 256 KiB. Replaced on upload. Expires after 30 minutes. Never upload private data.", "Un archivo por pestaña, hasta 256 KiB. Cada subida reemplaza el anterior. Vence en 30 minutos. Evita datos privados.")}</p><form data-form="upload"><label class="control" for="file"><span>${t("Choose a file","Elige un archivo")}</span><input type="file" id="file" name="file" required></label><button>${t("Upload", "Subir")}</button></form></section>
 <section><div class="line"><strong>${file ? esc(file.name) : t("No files", "Sin archivos")}</strong>${btn("refresh", t("Refresh", "Actualizar"), "", true)}</div>${file ? `<p>${file.size} bytes</p><meter max="262144" value="${file.size}"></meter><div class="tools">${btn("download", t("Download", "Descargar"))}${btn("delete", t("Remove", "Eliminar"), "", true)}</div>` : ""}</section>`;
}
async function action(a, d) {
  if (a === "upload") {
    const f = d.get("file");
    if (f.size > 262144)
      return notice(t("File exceeds 256 KiB", "El archivo supera 256 KiB"));
    const bytes = new Uint8Array(await f.arrayBuffer());
    let binary = "";
    for (const n of bytes) binary += String.fromCharCode(n);
    await api(token, "POST", {
      name: f.name,
      size: f.size,
      body: btoa(binary),
    });
  }
  if (a === "delete") await api(token, "DELETE");
  await refresh();
  if (a === "download" && file) {
    const bytes = Uint8Array.from(atob(file.body), (s) => s.charCodeAt(0));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([bytes], { type: "application/octet-stream" }),
    );
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
}
show();
refresh().catch(failure);
