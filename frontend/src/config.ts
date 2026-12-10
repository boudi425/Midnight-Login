const rawBackendUrl =
    import.meta.env.VITE_BACKEND_URL ||
    (import.meta.env.DEV ? "http://localhost:3000" : "");

export const BACKEND_URL = rawBackendUrl.replace(/\/+$/, "");
