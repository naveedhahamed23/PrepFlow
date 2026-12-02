import api from "./api";

const resumeAnalysisService = {
  analyzeResume: (id, targetRole, jobDescription) =>
    api.post(`/resumes/${id}/analyze`, {
      targetRole,
      jobDescription,
    }),
};

export default resumeAnalysisService;
