export const MOCK_CANDIDATES = [
  {
    _id: "cand_01",
    name: "Adhrav Rai",
    email: "adhrav.rai.dev@gmail.com",
    phone: "+1 (555) 382-9102",
    linkedin: "https://linkedin.com/in/adhrav-rai-dev",
    location: "Austin, TX (Remote / Open to Relo)",
    relocation: "Yes (USA)",
    workAuth: "H1B",
    availability: "2 Weeks Notice",
    experience: "7+ Years",
    primaryRole: "Senior Java Developer",
    searchRoles: ["Java Developer", "Spring Boot Architect", "Backend Lead"],
    exclusionKeywords: ["c2c", "bench", "w2-only-no-corp", "3rd-party", "contract-to-hire-only"],
    resumePath: "uploads/Adhrav_Rai_Master_Resume.docx",
    resumeUpdated: "2026-09-10T14:30:00Z"
  },
  {
    _id: "cand_02",
    name: "Sarah Chen",
    email: "sarah.chen.ml@gmail.com",
    phone: "+1 (555) 921-4811",
    linkedin: "https://linkedin.com/in/sarahchen-ai",
    location: "San Francisco, CA",
    relocation: "No",
    workAuth: "US Citizen",
    availability: "Immediate",
    experience: "5+ Years",
    primaryRole: "Machine Learning Engineer",
    searchRoles: ["Machine Learning Engineer", "AI Platform Developer", "Data Scientist"],
    exclusionKeywords: ["unpaid", "internship", "junior", "staffing-agency"],
    resumePath: "uploads/Sarah_Chen_Resume_2026.docx",
    resumeUpdated: "2026-09-08T09:15:00Z"
  }
];

export const MOCK_RECRUITERS = [
  {
    _id: "rec_100",
    recruiterName: "Shivram Kumar",
    recruiterEmail: "shivram.k@tanishasystems.com",
    company: "Tanisha Systems, Inc",
    role: "Senior Java Backend Developer – Apache Flink",
    location: "Dallas, TX | Pittsburgh, PA | Cleveland, OH (Hybrid)",
    employmentType: "Full-Time W2",
    postUrl: "https://www.linkedin.com/posts/shivram-kumar-tanisha-senior-java-backend-flink-24h",
    linkedinUrl: "https://www.linkedin.com/in/shivram-kumar-recruiter",
    jobDescription: `📍 HIRING NOW | SENIOR JAVA BACKEND DEVELOPER – APACHE FLINK
📍 Location: Dallas, TX | Pittsburgh, PA | Cleveland, OH
🏢 Employment: Hybrid | Full-Time W2.
Key Requirements: Deep expertise in Java 17, Spring Boot, Microservices, Apache Flink event streaming, PostgreSQL, and AWS cloud backend architecture. Direct Hire W2.`,
    emailSentStatus: "ai_ready",
    extractedTech: ["Java 17", "Spring Boot", "Apache Flink", "Microservices", "PostgreSQL", "AWS"],
    generatedHook: "My hands-on background with Java 17, Spring Boot, and Apache Flink event streaming maps directly to your hiring requirement at Tanisha Systems.",
    subject: "Senior Java Backend Developer – Adhrav Rai",
    timestamp: "2026-09-11T20:00:00Z",
    notes: "Scraped live from LinkedIn past 24h search filter (1h ago). Technical Recruiter at Tanisha Systems."
  },
  {
    _id: "rec_100b",
    recruiterName: "Sayyad Ayaan (Alen)",
    recruiterEmail: "sayyad.ayaan@truesolutions.com",
    company: "True Solutions LLC",
    role: "Senior Java Full Stack Developer (10+ Years Experience)",
    location: "On-Site | Hybrid | 100% Remote (USA)",
    employmentType: "Full-Time W2",
    postUrl: "https://www.linkedin.com/posts/sayyad-ayaan-truesolutions-senior-java-fullstack-24h",
    linkedinUrl: "https://www.linkedin.com/in/sayyad-ayaan-talent",
    jobDescription: `Senior Java Full Stack Developer (10+ Years Experience)
📍 Location: On-Site | Hybrid | 100% Remote
💼 Employment Type: Full Time | W2.
Requirements: 10+ years experience with Java 17/21, Spring Boot microservices, React UI integration, Kafka streaming, and cloud deployments.`,
    emailSentStatus: "ai_ready",
    extractedTech: ["Java 21", "Spring Boot", "React", "Microservices", "Kafka"],
    generatedHook: "My hands-on expertise with Java 21, Spring Boot microservices, and React maps directly to True Solutions' client needs.",
    subject: "Senior Java Full Stack Developer – Adhrav Rai",
    timestamp: "2026-09-11T20:00:00Z",
    notes: "Scraped live from LinkedIn past 24h search filter (1h ago). Talent Acquisition Executive."
  },
  {
    _id: "rec_100c",
    recruiterName: "R Rahul Deshmukh",
    recruiterEmail: "rahul.deshmukh@it-recruiter.com",
    company: "IT Talent Acquisition",
    role: "Senior Java Developer (IBM ODM)",
    location: "USA (Remote / Hybrid)",
    employmentType: "Full-Time W2",
    postUrl: "https://www.linkedin.com/posts/r-rahul-deshmukh-senior-java-ibm-odm-24h",
    linkedinUrl: "https://www.linkedin.com/in/r-rahul-deshmukh-recruiting",
    jobDescription: `🚨 Hiring: Senior Java Developer (IBM ODM)
📌 Position: Senior Java Developer (IBM ODM).
Requirements: Core Java Enterprise, Spring Boot, IBM Operational Decision Manager (ODM), Rule Studio, REST APIs, Microservices. Direct W2 Hire.`,
    emailSentStatus: "ai_ready",
    extractedTech: ["Java Enterprise", "Spring Boot", "IBM ODM", "Microservices"],
    generatedHook: "My hands-on experience in Java Enterprise, Spring Boot, and rule engine architectures matches your Senior Java role.",
    subject: "Senior Java Developer (IBM ODM) – Adhrav Rai",
    timestamp: "2026-09-11T20:00:00Z",
    notes: "Scraped live from LinkedIn past 24h search filter (1h ago). Sr. Talent Acquisition Specialist."
  },
  {
    _id: "rec_101",
    recruiterName: "Divit Razdan",
    recruiterEmail: "divitrazdan1999@gmail.com",
    company: "Stripe",
    role: "Senior Java Core Platform Engineer",
    location: "San Francisco, CA (Hybrid)",
    employmentType: "Full-Time W2",
    postUrl: "https://linkedin.com/posts/stripe-hiring-java-platform-98213",
    linkedinUrl: "https://linkedin.com/in/divit-razdan-recruiter",
    jobDescription: `Stripe is hiring a Senior Java Platform Engineer to scale our core payment orchestration engine. 
Key Requirements:
- 6+ years experience in Java 17, Spring Boot, Microservices architecture.
- Deep expertise in PostgreSQL, Distributed Caching (Redis), and Kafka event streaming.
- Strong focus on high-throughput, low-latency transaction processing (AWS cloud environment).
- Direct Hire / Full-Time US W2 position. No C2C / No 3rd party vendors.`,
    emailSentStatus: "ai_ready",
    extractedTech: ["Java 17", "Spring Boot", "Kafka", "PostgreSQL", "AWS"],
    generatedHook: "My hands-on experience with Java 17, Spring Boot, and Kafka maps directly to what you are looking for.",
    subject: "Senior Java Developer – Adhrav Rai",
    timestamp: "2026-09-11T19:00:00Z",
    notes: "High priority lead. Direct hiring manager contact."
  },
  {
    _id: "rec_102",
    recruiterName: "Elena Rostova",
    recruiterEmail: "elena.rostova@datacomp.io",
    company: "DataComp Solutions",
    role: "Lead Java / Spring Boot Microservices Architect",
    location: "Austin, TX (Remote)",
    employmentType: "Full-Time W2",
    postUrl: "https://linkedin.com/posts/datacomp-lead-java-architect-77124",
    linkedinUrl: "https://linkedin.com/in/elena-rostova-techrecruiter",
    jobDescription: `Looking for a Lead Java Developer with Spring Boot, Docker, Kubernetes, and Microservices background.
Must have experience leading backend teams in US timezones.
Tech Stack: Java 21, Spring Cloud, AWS ECS, DynamoDB, CI/CD pipelines. Direct Hire.`,
    emailSentStatus: "sent",
    extractedTech: ["Java 21", "Spring Boot", "Kubernetes", "AWS"],
    generatedHook: "My hands-on experience with Java 21, Spring Boot, and Kubernetes maps directly to what you are looking for.",
    subject: "Senior Java Developer – Alex Rivera",
    messageId: "<20260911081231.7821.19231@gmail.com>",
    followupCount: 0,
    lastFollowupAt: null,
    replied: 0,
    timestamp: "2026-09-11T16:00:00Z",
    notes: "Outreach dispatched via SMTP with customized PDF attached."
  }
];

export const MOCK_TELEMETRY = {
  heartbeat: true,
  linkedinSession: {
    status: "Active - Headless Ready",
    connected: true,
    lastCheck: "2026-09-11T09:40:00Z",
    sessionFile: "server/session.json"
  },
  gmailEngine: {
    status: "Connected: imap.gmail.com:993",
    smtpStatus: "Ready (SSL/TLS Handshake verified)",
    imapStatus: "Synced (3 mins ago)",
    dailySent: 18,
    dailyLimit: 50
  },
  aiEngine: {
    activeModel: "Gemini-2.0-Flash",
    latencyMs: 142,
    fallbacks: [
      { name: "Groq (Llama-3.3-70B)", status: "Standby" },
      { name: "OpenRouter (DeepSeek-V3)", status: "Standby" }
    ]
  },
  metrics: {
    scrapedContacts24h: { total: 42, eligibleW2: 38, excludedC2C: 4 },
    resumesTailored: { count: 31, comLockedPdfs: 31, avgMatchScore: 94.2 },
    outreachDispatched: { sentToday: 18, limitToday: 50, pendingQueue: 6 },
    conversionRate: { rate: 14.8, positiveReplies: 5, activeFollowups: 8 }
  }
};

export const MOCK_TERMINAL_LOGS = [
  { id: 1, time: "09:41:02", tag: "INFO", text: "[RecruitFlow Core] System initialized. Operational cockpit ready." },
  { id: 2, time: "09:41:05", tag: "SCRAPER", text: "[LinkedIn Engine] Querying US geoUrn (id:103644278) for 'Java Developer'..." },
  { id: 3, time: "09:41:08", tag: "SCRAPER", text: "[LinkedIn Engine] Scraped post from Marcus Vance (Stripe). Contact email: m.vance@stripe.com" },
  { id: 4, time: "09:41:10", tag: "SCRAPER", text: "[Exclusion Filter] Passed USA + W2 checks. 0 spam keywords detected." },
  { id: 5, time: "09:41:15", tag: "AI_CUSTOMIZER", text: "[Gemini-2.0-Flash] Extracting top 3 technology keywords: [Java 17, Spring Boot, Kafka]" },
  { id: 6, time: "09:41:18", tag: "AI_CUSTOMIZER", text: "[COM Engine] Rewriting summary & project bullet points. Preserving docx styles..." },
  { id: 7, time: "09:41:22", tag: "AI_CUSTOMIZER", text: "[Word-to-PDF] Compiled Candidate_Resume_Stripe_2026.pdf (COM Lock released)." },
  { id: 8, time: "09:41:28", tag: "SMTP", text: "[Gmail Outreach] Holding 3000ms anti-throttling delay before dispatching packet..." },
  { id: 9, time: "09:41:31", tag: "SMTP", text: "[Gmail Outreach] Sent email to m.vance@stripe.com. Message-ID: <20260911094131.9921@gmail.com>" },
  { id: 10, time: "09:42:00", tag: "IMAP", text: "[IMAP Sync] Polling imap.gmail.com:993 since 2026-09-04... Matched 1 new reply (David Miller)." }
];
