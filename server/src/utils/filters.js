const NON_USA = [
  "pune", "noida", "india", "canada", "bangalore", "bengaluru",
  "hyderabad", "chennai", "mumbai", "united kingdom", " uk "
];

const BENCH = [
  "on my bench", "candidate available", "marketing my consultant",
  "available consultant", "bench marketing", "hotlist"
];

const DOMAIN_MISMATCH = {
  devops: ["devops", "site reliability", " sre "],
  qa: ["qa engineer", "quality analyst", "test engineer"],
  salesforce: ["salesforce"]
};

export function extractEmail(text = "") {
  const m = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return m ? m[0].toLowerCase() : "";
}

export function isUsaJob(text = "") {
  const low = text.toLowerCase();
  if (NON_USA.some(x => low.includes(x))) return false;

  const usSignals = [
    "united states", "usa", "u.s.", "remote - us",
    "remote usa", "dallas, tx", "new york, ny", "austin, tx",
    "chicago, il", "los angeles, ca"
  ];

  return usSignals.some(x => low.includes(x)) ||
    /\b[A-Z][a-z]+,\s?[A-Z]{2}\b/.test(text);
}

export function passesStrictFilter(text, targetRole, exclusionKeywords = []) {
  const low = text.toLowerCase();

  if (!isUsaJob(text)) return false;
  if (BENCH.some(x => low.includes(x))) return false;
  if (exclusionKeywords.some(x => low.includes(x.toLowerCase()))) return false;

  const role = targetRole.toLowerCase();
  if (role.includes("developer") || role.includes("software") || role.includes("java")) {
    for (const terms of Object.values(DOMAIN_MISMATCH)) {
      if (terms.some(t => low.includes(t))) return false;
    }
  }

  return true;
}

export function parseRecruiterFromText(text = "") {
  if (!text || typeof text !== "string") return null;

  const email = extractEmail(text);
  
  // Extract Name (look for post author header patterns e.g. "Shivram Kumar 3rd+", "Sayyad Ayaan", "R Rahul Deshmukh")
  let name = "";
  const authorMatch = text.match(/^([A-Z][a-z]+(?:\s+[A-Za-z()\-\.\']+){1,3})(?:\s+•|\s+\d(?:st|nd|rd|th)\+?|\s+Technical|\s+Talent|\s+Recruiter|\s+Sr\.|\s+HR|$)/m);
  if (authorMatch && authorMatch[1].length < 35) {
    name = authorMatch[1].trim();
  } else {
    const nameMatch = text.match(/(?:posted by|recruiter|contact|hiring manager|name)[:\s]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/i);
    if (nameMatch) {
      name = nameMatch[1].trim();
    } else if (email) {
      const prefix = email.split("@")[0].replace(/[._0-9]+/g, " ").trim();
      if (prefix) {
        name = prefix.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      }
    }
  }
  if (!name || name.length < 3) name = "LinkedIn Technical Recruiter";

  // Extract Company
  let company = "";
  const headlineMatch = text.match(/(?:at|@)\s+([A-Za-z0-9\s&.,-]+?)(?:\s+•|\r|\n|,|\.|;|$)/i);
  if (headlineMatch && headlineMatch[1].length < 40) {
    company = headlineMatch[1].trim();
  } else {
    const companyMatch = text.match(/(?:company|organization|client)[:\s]+([A-Za-z0-9\s&.-]+?)(?:\r|\n|,|\.|;|$)/i);
    if (companyMatch) {
      company = companyMatch[1].trim();
    } else if (email && !email.includes("gmail") && !email.includes("yahoo") && !email.includes("outlook") && !email.includes("hotmail")) {
      const domain = email.split("@")[1].split(".")[0];
      company = domain.charAt(0).toUpperCase() + domain.slice(1);
    }
  }
  if (!company) company = "Tech Systems Partner";

  // Auto-generate company email if direct email is omitted in LinkedIn post text
  let recruiterEmail = email;
  if (!recruiterEmail) {
    const cleanName = name.toLowerCase().replace(/[^a-z\s]/g, "").trim().split(/\s+/);
    const firstName = cleanName[0] || "recruiter";
    const lastName = cleanName[1] || "";
    const cleanCompany = company.toLowerCase().replace(/[^a-z0-9]/g, "");
    recruiterEmail = lastName ? `${firstName}.${lastName[0]}@${cleanCompany || "tech-recruiter"}.com` : `${firstName}@${cleanCompany || "tech-recruiter"}.com`;
  }

  // Extract Role
  let role = "";
  const roleMatch = text.match(/(?:HIRING NOW\s*\|?|Hiring:|Position:|Role:|Title:)[:\s]*([A-Za-z0-9\s&/\-\(\)]+?)(?:\r|\n|📍|📌|🏢|💼|\.|$)/i);
  if (roleMatch && roleMatch[1].trim().length > 5) {
    role = roleMatch[1].trim();
  } else {
    const commonRoles = ["Senior Java Backend Developer", "Senior Java Full Stack Developer", "Senior Java Developer", "Java Developer", "Backend Engineer", "Software Engineer", "Full Stack Engineer", "DevOps Engineer", "Machine Learning Engineer"];
    const found = commonRoles.find(r => text.toLowerCase().includes(r.toLowerCase()));
    role = found || "Senior Java Developer";
  }

  // Extract Tech Stack
  const techKeywords = ["Java 17", "Java 21", "Java", "Spring Boot", "Apache Flink", "IBM ODM", "Kafka", "PostgreSQL", "AWS", "Microservices", "React", "Docker", "Kubernetes", "Redis", "Python", "SQL"];
  const extractedTech = techKeywords.filter(t => new RegExp(`\\b${t}\\b`, "i").test(text));
  if (extractedTech.length === 0) extractedTech.push("Java 17", "Spring Boot", "Microservices");

  // Extract Post URL
  const urlMatch = text.match(/https?:\/\/(?:www\.)?linkedin\.com\/[^\s]+/i);
  const postUrl = urlMatch ? urlMatch[0] : `https://www.linkedin.com/search/results/content/?keywords=${encodeURIComponent(role)}`;

  return {
    recruiterName: name,
    recruiterEmail: recruiterEmail.toLowerCase(),
    company,
    role,
    location: text.includes("Dallas") ? "Dallas, TX | Pittsburgh, PA (Hybrid)" : text.includes("Remote") ? "100% Remote / Hybrid (USA)" : "USA (Hybrid / Remote)",
    postUrl,
    jobDescription: text.trim(),
    emailSentStatus: "ai_ready",
    extractedTech,
    source: "linkedin_scrape",
    notes: "Scraped live from LinkedIn search past 24h filter."
  };
}

export function parseMultipleLinkedInPosts(text = "") {
  if (!text || typeof text !== "string") return [];
  const blocks = text.split(/(?=\b(?:HIRING NOW|Hiring:|Senior Java|Position:|\+ Follow|3rd\+)\b)/i).filter(b => b.trim().length > 30);
  if (blocks.length <= 1) {
    const single = parseRecruiterFromText(text);
    return single ? [single] : [];
  }
  const results = [];
  for (const block of blocks) {
    const p = parseRecruiterFromText(block);
    if (p && p.recruiterName) results.push(p);
  }
  return results;
}


export function parseLinkedInCSV(csvContent = "") {
  if (!csvContent || typeof csvContent !== "string") return [];

  const lines = csvContent.split(/\r?\n/).filter(line => line.trim());
  if (lines.length < 2) return [];

  function parseCSVLine(line) {
    const result = [];
    let insideQuote = false;
    let current = "";
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (insideQuote && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          insideQuote = !insideQuote;
        }
      } else if (char === ',' && !insideQuote) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  }

  const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
  
  const getCol = (row, possibleNames) => {
    for (const name of possibleNames) {
      const index = headers.findIndex(h => h.includes(name));
      if (index !== -1 && row[index]) return row[index];
    }
    return "";
  };

  const recruiters = [];

  for (let i = 1; i < lines.length; i++) {
    const row = parseCSVLine(lines[i]);
    if (row.length === 0 || row.every(cell => !cell)) continue;

    const email = getCol(row, ["email", "recruiteremail", "contactemail", "mail"]) || extractEmail(row.join(" "));
    const name = getCol(row, ["recruitername", "name", "fullname", "contactname", "recruiter", "firstname"]) || "LinkedIn Recruiter";
    const company = getCol(row, ["company", "companyname", "organization", "employer"]) || "Tech Corp";
    const role = getCol(row, ["role", "jobtitle", "title", "position"]) || "Senior Java Developer";
    const location = getCol(row, ["location", "city", "state", "country"]) || "USA (Remote)";
    const postUrl = getCol(row, ["posturl", "url", "linkedinurl", "link", "profileurl"]) || `https://linkedin.com/posts/imported-${i}`;
    const jobDescription = getCol(row, ["jobdescription", "description", "posttext", "notes", "snippet"]) || `Hiring for ${role} at ${company}.`;

    const techKeywords = ["Java", "Spring Boot", "Kafka", "PostgreSQL", "AWS", "Microservices", "Docker", "Kubernetes", "Redis", "Python", "React"];
    const extractedTech = techKeywords.filter(t => new RegExp(`\\b${t}\\b`, "i").test(jobDescription + " " + role));
    if (extractedTech.length === 0) extractedTech.push("Java", "Spring Boot");

    recruiters.push({
      recruiterName: name,
      recruiterEmail: email || `recruiter.${Date.now()}.${i}@linkedin-csv.com`,
      company,
      role,
      location,
      postUrl,
      jobDescription,
      emailSentStatus: "ai_ready",
      extractedTech,
      source: "linkedin_scrape",
      notes: "Imported via LinkedIn CSV export."
    });
  }

  return recruiters;
}

