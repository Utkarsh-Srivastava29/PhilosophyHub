// One place for the API address and auth headers.
export const API = import.meta.env.VITE_BACKEND_URI || "http://localhost:5000";

export const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/** fetch JSON from the API; throws an Error with the server's message on failure. */
export async function api(path, { method = "GET", body, headers = {}, raw } = {}) {
  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers: raw ? { ...authHeaders(), ...headers } : { "content-type": "application/json", ...authHeaders(), ...headers },
      body: raw ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can't reach PhilosophyHub right now. Please check your connection and try again.");
  }
  let data = {};
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON body */
  }
  if (!res.ok || data.success === false) {
    const err = new Error(data.message || "Something went wrong. Please try again.");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
