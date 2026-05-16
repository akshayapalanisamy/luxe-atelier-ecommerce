// src/api.js — Axios-free fetch wrapper for all backend calls
const BASE = "/api";

function getToken() {
  return localStorage.getItem("luxe_token");
}

async function req(method, path, body) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

// Auth
export const authApi = {
  login:    (email, password)   => req("POST", "/auth/login",    { email, password }),
  register: (name, email, pass) => req("POST", "/auth/register", { name, email, password: pass }),
  me:       ()                  => req("GET",  "/auth/me"),
};

// Products
export const productApi = {
  list:   (params = {}) => req("GET",    `/products?${new URLSearchParams(params)}`),
  get:    (id)          => req("GET",    `/products/${id}`),
  create: (data)        => req("POST",   "/products",    data),
  update: (id, data)    => req("PUT",    `/products/${id}`, data),
  remove: (id)          => req("DELETE", `/products/${id}`),
  review: (id, data)    => req("POST",   `/products/${id}/reviews`, data),
};

// Orders
export const orderApi = {
  place:       (data) => req("POST",  "/orders",        data),
  myOrders:    ()     => req("GET",   "/orders/my"),
  all:         (q)    => req("GET",   `/orders?${new URLSearchParams(q)}`),
  get:         (id)   => req("GET",   `/orders/${id}`),
  updateStatus:(id,s) => req("PATCH", `/orders/${id}/status`, { status: s }),
  stats:       ()     => req("GET",   "/orders/admin/stats"),
};

// Users
export const userApi = {
  list:   ()       => req("GET",    "/users"),
  update: (id, d)  => req("PUT",    `/users/${id}`, d),
  remove: (id)     => req("DELETE", `/users/${id}`),
  updateProfile: (d) => req("PUT",  "/users/profile/me", d),
};
