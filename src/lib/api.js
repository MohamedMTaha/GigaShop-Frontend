const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

function getToken() {
  return localStorage.getItem("token");
}

export class ApiError extends Error {
  constructor(message, status, payload = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

async function request(path, {
  method = "GET",
  body,
  isFormData = false,
  requiresAuth = true,
} = {}) {
  const headers = {};
  const token = getToken();

  if (requiresAuth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (!isFormData && body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    // Some successful/error responses have no JSON body.
  }

  if (!res.ok) {
    const message = data?.message || "Something went wrong. Please try again.";
    throw new ApiError(message, res.status, data);
  }

  return data;
}

export const api = {
  get: (path, opts = {}) => request(path, { ...opts }),
  post: (path, body, opts = {}) => request(path, { method: "POST", body, ...opts }),
  patch: (path, body, opts = {}) => request(path, { method: "PATCH", body, ...opts }),
  delete: (path, opts = {}) => request(path, { method: "DELETE", ...opts }),
};

export { getToken, BASE_URL };
