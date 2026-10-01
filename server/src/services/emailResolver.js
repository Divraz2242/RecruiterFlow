import dns from "dns";

const resolveMxAsync = dns.promises.resolveMx;

export class EmailResolver {
  static sanitize(str = "") {
    return String(str)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]/g, "");
  }

  static extractDomain(companyOrDomain = "") {
    if (!companyOrDomain) return "tech-recruiter.com";
    if (companyOrDomain.includes(".")) {
      return companyOrDomain.toLowerCase().replace(/https?:\/\//, "").replace(/\/.*$/, "").trim();
    }
    const clean = this.sanitize(companyOrDomain);
    return clean ? `${clean}.com` : "tech-recruiter.com";
  }

  static generatePermutations(firstName = "", lastName = "", domain = "company.com") {
    const f = this.sanitize(firstName);
    const l = this.sanitize(lastName);
    const d = domain.toLowerCase().trim();

    if (!f && !l) {
      return [{ email: `recruiter@${d}`, pattern: "{role}@{domain}", confidence: 0.40 }];
    }

    if (!l) {
      return [{ email: `${f}@${d}`, pattern: "{first}@{domain}", confidence: 0.70 }];
    }

    const firstInitial = f ? f.charAt(0) : "";

    return [
      { email: `${f}.${l}@${d}`, pattern: "{first}.{last}@{domain}", confidence: 0.85 },
      { email: `${firstInitial}${l}@${d}`, pattern: "{f}{last}@{domain}", confidence: 0.75 },
      { email: `${f}@${d}`, pattern: "{first}@{domain}", confidence: 0.70 },
      { email: `${f}_${l}@${d}`, pattern: "{first}_{last}@{domain}", confidence: 0.60 },
      { email: `${l}.${f}@${d}`, pattern: "{last}.{first}@{domain}", confidence: 0.50 }
    ];
  }

  static async verifyMxRecords(domain = "") {
    if (!domain || domain.includes("gmail") || domain.includes("yahoo") || domain.includes("outlook") || domain.includes("hotmail")) {
      return { mxValid: true, mxCount: 1, isPublicProvider: true };
    }

    try {
      const addresses = await resolveMxAsync(domain);
      if (addresses && addresses.length > 0) {
        return { mxValid: true, mxCount: addresses.length, isPublicProvider: false };
      }
      return { mxValid: false, mxCount: 0, isPublicProvider: false, error: "No MX records" };
    } catch (err) {
      return { mxValid: false, mxCount: 0, isPublicProvider: false, error: err.message };
    }
  }

  static async resolve(firstName = "", lastName = "", companyOrDomain = "", explicitEmail = "") {
    const domain = this.extractDomain(companyOrDomain);
    const mxResult = await this.verifyMxRecords(domain);

    // If explicit email is provided, validate format and score high
    if (explicitEmail && explicitEmail.includes("@")) {
      const explicitDomain = explicitEmail.split("@")[1]?.toLowerCase();
      const explicitMx = await this.verifyMxRecords(explicitDomain);
      const confidence = explicitMx.mxValid ? 0.95 : 0.65;
      return {
        email: explicitEmail.toLowerCase().trim(),
        emailConfidence: confidence,
        domain: explicitDomain,
        mxVerified: explicitMx.mxValid,
        heuristicEmails: [
          { email: explicitEmail.toLowerCase().trim(), pattern: "explicit", confidence }
        ]
      };
    }

    const permutations = this.generatePermutations(firstName, lastName, domain);

    // Apply MX Verification penalty or bonus
    const scoredCandidates = permutations.map(cand => {
      let finalScore = cand.confidence;
      if (mxResult.mxValid) {
        finalScore = Math.min(0.92, finalScore + 0.05);
      } else {
        // MX Lookup failure penalty
        finalScore = Math.max(0.20, finalScore - 0.35);
      }

      return {
        email: cand.email,
        pattern: cand.pattern,
        confidence: Number(finalScore.toFixed(2))
      };
    }).sort((a, b) => b.confidence - a.confidence);

    const topMatch = scoredCandidates[0] || { email: `recruiter@${domain}`, confidence: 0.30 };

    return {
      email: topMatch.email,
      emailConfidence: topMatch.confidence,
      domain,
      mxVerified: mxResult.mxValid,
      heuristicEmails: scoredCandidates
    };
  }
}

export default EmailResolver;
