import api from "./axiosInstance";
export const customersApi = {
  list:    (params)   => api.get("/api/v1/customers/", { params }).then(r => r.data),
  get:     (id)       => api.get(`/api/v1/customers/${id}`).then(r => r.data),
  create:  (data)     => api.post("/api/v1/customers/", data).then(r => r.data),
  update:  (id, data) => api.put(`/api/v1/customers/${id}`, data).then(r => r.data),
  deactivate: (id) => api.post("/api/v1/customers/" + id + "/deactivate").then(r => r.data),
  remove: (id) => api.delete("/api/v1/customers/" + id),
  history: (id)       => api.get(`/api/v1/customers/${id}/history`).then(r => r.data),
  // F1: emails a one-time link to the customer's own address; the response never contains the link.
  sendPasswordReset: (id) => api.post(`/api/v1/customers/${id}/send-password-reset`).then(r => r.data),
  passwordLink: (id)  => api.get(`/api/v1/customers/${id}/password-link`).then(r => r.data),
};
