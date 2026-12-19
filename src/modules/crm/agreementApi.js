// Small helpers for the agreement screens.
export const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL ||
  (["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? "http://localhost:5000/api"
    : "https://invoice.vjcoverseas.com/api");
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` });

export const roleFromToken = () => {
  try {
    const p = localStorage.getItem("vjc_invoice_auth").split(".")[1];
    return String(JSON.parse(atob(p.replace(/-/g, "+").replace(/_/g, "/"))).role || "").toLowerCase();
  } catch { return ""; }
};

// JSON call. Throws Error(message) with .problems when the server sends a list of problems.
export const call = async (path, { method = "GET", body, form } = {}) => {
  const headers = { ...authHeader() };
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }
  const r = await fetch(`${API}/agreements${path}`, { method, headers, body: payload });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data.success === false) {
    const e = new Error(data.message || "Request failed");
    e.problems = data.problems || [];
    throw e;
  }
  return data;
};

// Download or open a file from an authenticated URL.
export const fetchFile = async (path, { open = false, name = "agreement.pdf" } = {}) => {
  const r = await fetch(`${API}/agreements${path}`, { headers: authHeader() });
  if (!r.ok) {
    const d = await r.json().catch(() => ({}));
    throw new Error(d.message || "Could not get the file");
  }
  const url = URL.createObjectURL(await r.blob());
  if (open) { window.open(url, "_blank", "noopener"); setTimeout(() => URL.revokeObjectURL(url), 60000); return; }
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};
