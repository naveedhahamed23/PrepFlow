import api from "./api";

const resumeService = {
  getMyResumes: () => api.get("/resumes"),
  getResume: (id) => api.get(`/resumes/${id}`),
  saveResume: (data, name = "My Resume", template = "modern") =>
    api.post("/resumes", { data, name, template }),
  updateResume: (id, updates) => api.put(`/resumes/${id}`, updates),
  renameResume: (id, name) => api.patch(`/resumes/${id}/rename`, { name }),
  deleteResume: (id) => api.delete(`/resumes/${id}`),
  duplicateResume: (id) => api.post(`/resumes/${id}/versions`),
  uploadResume: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post("/resumes/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 60000,
    });
  },
  exportPdf: (data, template, name) =>
    api.post("/resumes/pdf", { data, template, name }, { responseType: "blob", timeout: 60000 }),
  downloadOriginal: (id) => api.get(`/resumes/${id}/original`, { responseType: "blob" }),
};

export default resumeService;
