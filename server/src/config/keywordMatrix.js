export const KEYWORD_MATRIX = [
  {
    roleId: "role_java_sr",
    roleCode: "JAVA_SR",
    title: "Senior Java Developer",
    candidateName: "Adhrav Rai",
    coreSkills: ["Java 17", "Java 21", "JVM", "Spring Boot", "Microservices", "Kafka", "PostgreSQL", "AWS"],
    titleTargets: ["Technical Recruiter", "Lead Tech Recruiter", "Talent Acquisition Specialist", "Engineering Recruiter", "Senior Talent Partner"],
    seniorityLevels: ["Mid-Senior level", "Lead", "Manager", "Director"],
    locationTargets: ["United States (Remote/Hybrid)", "EMEA Tech Hubs", "India Tech Hubs"],
    booleanQuery: '("Java" OR "JVM" OR "Spring Boot" OR "Microservices") AND ("Hiring" OR "Staffing" OR "Talent") AND ("Full-Time" OR "W2") -C2C -Bench -Hotlist',
    tags: ["Java", "Spring Boot", "Enterprise", "High-Throughput", "Fintech"]
  },
  {
    roleId: "role_fullstack_ts",
    roleCode: "FULLSTACK_TS",
    title: "Full-Stack Developer (React / Node)",
    candidateName: "Alex Rivera",
    coreSkills: ["React", "Node.js", "TypeScript", "Next.js", "GraphQL", "TailwindCSS", "PostgreSQL"],
    titleTargets: ["Software Engineering Recruiter", "Tech Talent Lead", "Founding Recruiter", "Engineering Talent Partner"],
    seniorityLevels: ["Senior", "Lead", "Principal"],
    locationTargets: ["San Francisco, CA", "Austin, TX", "New York, NY", "US Remote"],
    booleanQuery: '("Frontend" OR "Full Stack" OR "React" OR "Node" OR "TypeScript") AND ("Recruiting" OR "Hiring") AND ("W2")',
    tags: ["React", "TypeScript", "Node.js", "FullStack", "SaaS"]
  },
  {
    roleId: "role_ai_ml",
    roleCode: "AI_ML",
    title: "AI / Machine Learning Engineer",
    candidateName: "Sarah Chen",
    coreSkills: ["Python", "PyTorch", "LLMs", "NLP", "vLLM", "DeepSpeed", "Ray", "Triton", "CUDA"],
    titleTargets: ["AI Talent Specialist", "Machine Learning Recruiter", "Quant & Tech Talent Acquisition", "AI Lead Recruiter"],
    seniorityLevels: ["Senior", "Staff", "Principal", "Director"],
    locationTargets: ["San Francisco, CA", "Seattle, WA", "Boston, MA", "US Remote"],
    booleanQuery: '("Machine Learning" OR "AI" OR "PyTorch" OR "LLM" OR "NLP") AND ("Talent" OR "Hiring" OR "Recruiter")',
    tags: ["AI", "PyTorch", "LLM", "MLOps", "Deep Learning"]
  },
  {
    roleId: "role_devops_sre",
    roleCode: "DEVOPS_SRE",
    title: "DevOps / Cloud Platform Engineer",
    candidateName: "Marcus Vance",
    coreSkills: ["Kubernetes", "AWS", "Terraform", "Docker", "Ansible", "Prometheus", "Datadog", "CI/CD"],
    titleTargets: ["DevOps Recruiter", "Cloud Infrastructure Talent Partner", "SRE Recruiter", "Tech Talent Specialist"],
    seniorityLevels: ["Lead", "Principal", "Architect"],
    locationTargets: ["Dallas, TX", "Chicago, IL", "Austin, TX", "US Remote"],
    booleanQuery: '("Kubernetes" OR "Terraform" OR "AWS" OR "DevOps" OR "SRE") AND ("Hiring" OR "Staffing")',
    tags: ["DevOps", "Kubernetes", "AWS", "Terraform", "Infrastructure"]
  }
];

export function getRoleConfigById(roleId) {
  if (!roleId) return KEYWORD_MATRIX[0];
  const found = KEYWORD_MATRIX.find(r => r.roleId === roleId || r.roleCode === roleId.toUpperCase() || r.title.toLowerCase().includes(roleId.toLowerCase()));
  return found || KEYWORD_MATRIX[0];
}
