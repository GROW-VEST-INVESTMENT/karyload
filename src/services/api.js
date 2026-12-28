const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:4000/api" : "")).replace(/\/+$/, "");

let token = localStorage.getItem("karyload_admin_token");

export function setAdminToken(nextToken) {
  token = nextToken;
  if (nextToken) localStorage.setItem("karyload_admin_token", nextToken);
  else {
    localStorage.removeItem("karyload_admin_token");
    localStorage.removeItem("karyload_admin_role");
  }
}

export function setAdminRole(role) {
  if (role) localStorage.setItem("karyload_admin_role", role);
  else localStorage.removeItem("karyload_admin_role");
}

async function request(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error("The Karyload service is not configured for this portal. Verify the API URL in the site settings, then redeploy.");
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      }
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("We couldn’t connect to Karyload services. Confirm the service is online and this site is authorized to connect.");
    }
    throw error;
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(body?.message || "The request could not be completed");
    error.status = response.status;
    throw error;
  }
  return body;
}

export const api = {
  login: (identifier, password) => {
    const normalizedIdentifier = identifier.trim();
    const credentials = normalizedIdentifier.includes("@")
      ? { email: normalizedIdentifier.toLowerCase(), password }
      : { phone: normalizedIdentifier, password };
    return request("/auth/login", { method: "POST", body: JSON.stringify(credentials) });
  },
  me: () => request("/auth/me"),
  overview: () => request("/admin/overview"),
  users: (params = {}) => request(`/admin/users?${new URLSearchParams(params)}`),
  shipments: (params = {}) => request(`/admin/shipments?${new URLSearchParams(params)}`),
  manifestOptions: () => request("/admin/manifest-options"),
  pendingKyc: () => request("/admin/kyc/pending"),
  reviewKyc: (id, payload) => request(`/admin/kyc/${id}/review`, { method: "POST", body: JSON.stringify(payload) }),
  manifests: () => request("/admin/manifests"),
  createManifest: (payload) => request("/admin/manifests", { method: "POST", body: JSON.stringify(payload) }),
  escrow: (params = {}) => request(`/admin/escrow?${new URLSearchParams(params)}`),
  antiLeakage: () => request("/admin/anti-leakage"),
  hubEligible: (q = "") => request(`/waybills/hub/eligible?${new URLSearchParams({ q })}`),
  hubIntake: (payload) => request("/waybills/hub/intake", { method: "POST", body: JSON.stringify(payload) })
};
