import axios from "axios";

const api = axios.create({ baseURL: "http://localhost:5000/api" });

// Attach the JWT to every request once the user has logged in.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token is missing/expired, bounce back to the login screen instead of
// silently failing every request.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("auth:logout"));
    }
    return Promise.reject(err);
  }
);

// Resumes/generated docs are served from /uploads and /generated, which now
// require auth too — so plain <a href> links won't work. This fetches the
// file as a blob with the auth header and opens it in a new tab.
export async function openAuthedFile(relativePath) {
  const token = localStorage.getItem("token");
  const url = `http://localhost:5000/${relativePath.replace(/^\/?/, "")}`;
  const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new Error(`Could not open file (${res.status})`);
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  window.open(objectUrl, "_blank");
}

export default api;
