import api from "./api";

const coverLetterService = {
  generateCoverLetter: (payload) => api.post("/resumes/cover-letter", payload),
};

export default coverLetterService;
