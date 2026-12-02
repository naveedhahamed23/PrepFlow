export function getAiErrorMessage(error) {
  const backendMessage = error?.response?.data?.message;
  if (typeof backendMessage === "string" && backendMessage.trim()) {
    return backendMessage.trim();
  }

  const status = error?.response?.status;
  if (status === 429) {
    return "PrepFlow AI is busy right now. Please wait a moment and try again.";
  }
  if (status >= 500) {
    return "PrepFlow AI is temporarily unavailable. Your message is kept; please try again shortly.";
  }
  if (status === 401) {
    return "Your session has expired. Sign in again to continue using PrepFlow AI.";
  }
  if (!error?.response && (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT")) {
    return "The AI request took too long. Your message is kept; please try again.";
  }
  if (!error?.response) {
    return "Could not reach PrepFlow AI. Check your connection and try again.";
  }
  return "PrepFlow AI could not complete that request. Please try again.";
}
