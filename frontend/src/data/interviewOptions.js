export const interviewTypes = [
  { value: "technical", label: "Technical" },
  { value: "behavioral", label: "Behavioral" },
  { value: "system-design", label: "System design" },
  { value: "hr", label: "HR" },
  { value: "custom", label: "Custom interview" },
];

export const topicsByType = {
  technical: [
    { value: "dsa", label: "Data structures and algorithms" },
    { value: "fullstack", label: "Full stack development" },
    { value: "java", label: "Java and Spring Boot" },
    { value: "ml", label: "Machine learning and AI" },
    { value: "dbms", label: "Database systems" },
    { value: "custom", label: "Custom topic" },
  ],
  behavioral: [
    { value: "general", label: "General behavioral" },
    { value: "product", label: "Product management" },
    { value: "leadership", label: "Leadership" },
    { value: "custom", label: "Custom topic" },
  ],
  "system-design": [
    { value: "scalability", label: "Scalability and architecture" },
    { value: "api", label: "API design" },
    { value: "database", label: "Database design" },
    { value: "custom", label: "Custom topic" },
  ],
  hr: [
    { value: "general", label: "General HR" },
    { value: "career", label: "Career goals" },
    { value: "company-fit", label: "Company fit" },
    { value: "custom", label: "Custom topic" },
  ],
  custom: [{ value: "custom", label: "Custom topic" }],
};

export const difficulties = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
  { value: "adaptive", label: "Adaptive" },
];

export const durations = [
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
  { value: 45, label: "45 minutes" },
  { value: 60, label: "60 minutes" },
];

export const interviewModes = [
  { value: "voice", label: "Voice" },
  { value: "text", label: "Text" },
];

export const languages = [
  { value: "en-US", label: "English" },
  { value: "hi-IN", label: "Hindi" },
];

export const quickPresets = [
  {
    id: "technical",
    label: "Technical",
    config: { type: "technical", topic: "dsa", difficulty: "adaptive", durationMinutes: 30, mode: "voice", language: "en-US" },
  },
  {
    id: "behavioral",
    label: "Behavioral",
    config: { type: "behavioral", topic: "general", difficulty: "adaptive", durationMinutes: 30, mode: "text", language: "en-US" },
  },
];
