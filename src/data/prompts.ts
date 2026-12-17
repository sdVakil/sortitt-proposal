export type Domain =
  | "Software Engineer"
  | "Data Analyst"
  | "Cyber Security Specialist";

export type Intent = "hire" | "apply";

export type ResultCard = {
  title: string;
  domain: Domain;
  detail: string;
  mark: string;
  skills: string[];
  price: string;
  time: string;
};

export type PromptMatch = {
  id: string;
  label: string;
  reply: string;
  results: ResultCard[];
};

export const hirePrompts: PromptMatch[] = [
  {
    id: "software-project",
    label: "I want to build a Software Project",
    reply:
      "Five software engineers matched to a new product build, ranked for web and product delivery.",
    results: [
      {
        title: "Amina Rahman",
        domain: "Software Engineer",
        detail: "Ships web products from brief to release.",
        mark: "AR",
        skills: ["Product scoping", "React", "Next.js", "Release planning"],
        price: "$90/hour",
        time: "Starts in 5 days · 6–10 weeks",
      },
      {
        title: "Leo Martins",
        domain: "Software Engineer",
        detail: "Backend systems and API design.",
        mark: "LM",
        skills: ["API design", "Node.js", "PostgreSQL", "System design"],
        price: "$95/hour",
        time: "Starts next week · 8 weeks",
      },
      {
        title: "Priya Shah",
        domain: "Software Engineer",
        detail: "Full-stack product engineering.",
        mark: "PS",
        skills: ["TypeScript", "React", "Node.js", "Product engineering"],
        price: "$80/hour",
        time: "Available now · 4–12 weeks",
      },
      {
        title: "Jonah Adeyemi",
        domain: "Software Engineer",
        detail: "SaaS platforms and third-party integrations.",
        mark: "JA",
        skills: ["SaaS architecture", "Integrations", "REST APIs", "Auth"],
        price: "$100/hour",
        time: "Starts in 1 week · 8–12 weeks",
      },
      {
        title: "Elena Varga",
        domain: "Software Engineer",
        detail: "Frontend architecture and interface engineering.",
        mark: "EV",
        skills: ["Frontend architecture", "React", "Design systems", "Accessibility"],
        price: "$85/hour",
        time: "Starts in 3 days · 5–8 weeks",
      },
    ],
  },
  {
    id: "landing-page",
    label: "I want a Landing Page",
    reply:
      "Five software engineers who design and build marketing sites and launch pages.",
    results: [
      {
        title: "Sofia Alvarez",
        domain: "Software Engineer",
        detail: "Marketing sites and product launch pages.",
        mark: "SA",
        skills: ["Marketing sites", "Landing pages", "Responsive layout", "Analytics"],
        price: "$2,800 fixed",
        time: "2–3 weeks",
      },
      {
        title: "Hassan Iqbal",
        domain: "Software Engineer",
        detail: "Landing pages built to convert.",
        mark: "HI",
        skills: ["Conversion pages", "Page structure", "Next.js", "Tracking"],
        price: "$3,200 fixed",
        time: "3 weeks",
      },
      {
        title: "Maya Chen",
        domain: "Software Engineer",
        detail: "Campaign pages and lightweight design systems.",
        mark: "MC",
        skills: ["Campaign pages", "Design systems", "CSS", "Component libraries"],
        price: "$75/hour",
        time: "Starts this week · 2–4 weeks",
      },
      {
        title: "Oliver Grant",
        domain: "Software Engineer",
        detail: "Fast marketing sites in Next.js.",
        mark: "OG",
        skills: ["Next.js", "Performance", "SEO", "Marketing sites"],
        price: "$2,400 fixed",
        time: "10–14 days",
      },
      {
        title: "Nadia Khoury",
        domain: "Software Engineer",
        detail: "Brand landing pages and CMS builds.",
        mark: "NK",
        skills: ["Headless CMS", "Brand pages", "Content modeling", "Next.js"],
        price: "$3,500 fixed",
        time: "3–4 weeks",
      },
    ],
  },
  {
    id: "data-analyst",
    label: "I need a Data Analyst",
    reply: "Five data analysts matched to reporting, dashboards, and analysis.",
    results: [
      {
        title: "Farah Qureshi",
        domain: "Data Analyst",
        detail: "Dashboards and executive reporting.",
        mark: "FQ",
        skills: ["Dashboards", "SQL", "Executive reporting", "Data visualization"],
        price: "$70/hour",
        time: "Starts in 4 days · 3–6 weeks",
      },
      {
        title: "Samuel Okonkwo",
        domain: "Data Analyst",
        detail: "Product and growth analytics.",
        mark: "SO",
        skills: ["Growth analytics", "Funnels", "Retention", "SQL"],
        price: "$75/hour",
        time: "Available now · 4 weeks",
      },
      {
        title: "Hana Suzuki",
        domain: "Data Analyst",
        detail: "SQL, warehouses, and KPI models.",
        mark: "HS",
        skills: ["SQL", "Data warehouses", "KPI models", "dbt"],
        price: "$85/hour",
        time: "Starts in 1 week · 6 weeks",
      },
      {
        title: "Daniel Brooks",
        domain: "Data Analyst",
        detail: "Experiment analysis and forecasting.",
        mark: "DB",
        skills: ["Experiment analysis", "Forecasting", "Statistics", "SQL"],
        price: "$80/hour",
        time: "Starts next week · 3–5 weeks",
      },
      {
        title: "Layla Mansour",
        domain: "Data Analyst",
        detail: "Operational reporting for growing teams.",
        mark: "LM",
        skills: ["Operational reporting", "SQL", "Stakeholder reporting", "KPI design"],
        price: "$65/hour",
        time: "Starts in 2 days · 4 weeks",
      },
    ],
  },
  {
    id: "cyber-security",
    label: "I need a Cyber Security Specialist",
    reply:
      "Five cyber security specialists matched to review, hardening, and risk work.",
    results: [
      {
        title: "Omar Haddad",
        domain: "Cyber Security Specialist",
        detail: "Application security reviews.",
        mark: "OH",
        skills: ["Application security", "Code review", "OWASP", "Threat modeling"],
        price: "$120/hour",
        time: "Starts in 1 week · 2–3 weeks",
      },
      {
        title: "Chloe Nguyen",
        domain: "Cyber Security Specialist",
        detail: "Cloud and identity hardening.",
        mark: "CN",
        skills: ["Cloud security", "Identity", "IAM", "Hardening"],
        price: "$130/hour",
        time: "Starts in 5 days · 3 weeks",
      },
      {
        title: "Yusuf Demir",
        domain: "Cyber Security Specialist",
        detail: "Vulnerability assessment.",
        mark: "YD",
        skills: ["Vulnerability assessment", "Scanning", "Remediation plans", "Web apps"],
        price: "$4,500 fixed",
        time: "2 weeks",
      },
      {
        title: "Rebecca Cole",
        domain: "Cyber Security Specialist",
        detail: "Security audits for web products.",
        mark: "RC",
        skills: ["Security audits", "Web products", "Control review", "Reporting"],
        price: "$110/hour",
        time: "Starts next week · 2–4 weeks",
      },
      {
        title: "Karim Bensaid",
        domain: "Cyber Security Specialist",
        detail: "Risk review and control design.",
        mark: "KB",
        skills: ["Risk review", "Control design", "Assessment", "Reporting"],
        price: "$115/hour",
        time: "Starts in 1 week · 3 weeks",
      },
    ],
  },
];

export const jobPrompts: PromptMatch[] = [
  {
    id: "job-software",
    label: "I want a Software Project",
    reply: "Five open software projects you can apply for.",
    results: [
      {
        title: "Marketplace platform rebuild",
        domain: "Software Engineer",
        detail: "Harbor & Co · 8-week product build.",
        mark: "HC",
        skills: ["React", "Node.js", "PostgreSQL", "Product delivery"],
        price: "$18,000 budget",
        time: "8 weeks · starts in 2 weeks",
      },
      {
        title: "Customer portal",
        domain: "Software Engineer",
        detail: "Northwind Labs · Web app for account holders.",
        mark: "NL",
        skills: ["Web apps", "Authentication", "React", "APIs"],
        price: "$12,000 budget",
        time: "6 weeks",
      },
      {
        title: "Billing API",
        domain: "Software Engineer",
        detail: "Lumen Pay · Payments integration.",
        mark: "LP",
        skills: ["API design", "Payments", "Node.js", "Security"],
        price: "$15,000 budget",
        time: "7 weeks",
      },
      {
        title: "Internal tools suite",
        domain: "Software Engineer",
        detail: "Fieldnote · Admin tools for an operations team.",
        mark: "FN",
        skills: ["Internal tools", "Admin UI", "Integrations", "TypeScript"],
        price: "$9,500 budget",
        time: "5 weeks",
      },
      {
        title: "Companion app",
        domain: "Software Engineer",
        detail: "Kite Health · Product feature work.",
        mark: "KH",
        skills: ["Product features", "React", "APIs", "Web apps"],
        price: "$11,000 budget",
        time: "6 weeks",
      },
    ],
  },
  {
    id: "job-landing",
    label: "I want a Landing Page job",
    reply: "Five landing-page projects open for applications.",
    results: [
      {
        title: "Product launch page",
        domain: "Software Engineer",
        detail: "Brightpath · Launch site for a new product.",
        mark: "BP",
        skills: ["Landing pages", "Next.js", "Responsive design", "Analytics"],
        price: "$3,500 budget",
        time: "2 weeks",
      },
      {
        title: "Campaign landing page",
        domain: "Software Engineer",
        detail: "Alto Studio · Paid-campaign page.",
        mark: "AS",
        skills: ["Campaign pages", "Conversion layout", "Tracking", "Next.js"],
        price: "$2,800 budget",
        time: "10 days",
      },
      {
        title: "SaaS signup page",
        domain: "Software Engineer",
        detail: "Parcel · Signup and pricing page.",
        mark: "PA",
        skills: ["Signup flows", "Pricing pages", "Next.js", "Forms"],
        price: "$4,200 budget",
        time: "3 weeks",
      },
      {
        title: "Event registration page",
        domain: "Software Engineer",
        detail: "Forum North · Registration flow.",
        mark: "FN",
        skills: ["Registration flows", "Forms", "Email hooks", "Next.js"],
        price: "$2,200 budget",
        time: "2 weeks",
      },
      {
        title: "Pricing page redesign",
        domain: "Software Engineer",
        detail: "Copper Bank · Marketing page refresh.",
        mark: "CB",
        skills: ["Marketing pages", "Content layout", "Performance", "Next.js"],
        price: "$3,000 budget",
        time: "2 weeks",
      },
    ],
  },
  {
    id: "job-data",
    label: "I want Data Analyst work",
    reply: "Five data analyst roles open for applications.",
    results: [
      {
        title: "Executive dashboard",
        domain: "Data Analyst",
        detail: "Harbor & Co · Weekly leadership reporting.",
        mark: "HC",
        skills: ["Dashboards", "SQL", "Executive reporting", "Data visualization"],
        price: "$6,500 budget",
        time: "4 weeks",
      },
      {
        title: "Growth reporting",
        domain: "Data Analyst",
        detail: "Northwind Labs · Funnel and retention analysis.",
        mark: "NL",
        skills: ["Funnels", "Retention", "SQL", "Reporting"],
        price: "$5,800 budget",
        time: "3 weeks",
      },
      {
        title: "Warehouse model",
        domain: "Data Analyst",
        detail: "Lumen Pay · Metrics layer for finance data.",
        mark: "LP",
        skills: ["Data modeling", "SQL", "Warehouses", "Finance metrics"],
        price: "$8,000 budget",
        time: "5 weeks",
      },
      {
        title: "Experiment readout",
        domain: "Data Analyst",
        detail: "Fieldnote · Test analysis for product changes.",
        mark: "FN",
        skills: ["Experiment analysis", "Statistics", "SQL", "Reporting"],
        price: "$4,000 budget",
        time: "2 weeks",
      },
      {
        title: "Operations KPI pack",
        domain: "Data Analyst",
        detail: "Kite Health · Recurring operational reports.",
        mark: "KH",
        skills: ["KPI design", "Operational reporting", "SQL", "Dashboards"],
        price: "$4,800 budget",
        time: "3 weeks",
      },
    ],
  },
  {
    id: "job-security",
    label: "I want a Cyber Security role",
    reply: "Five cyber security roles open for applications.",
    results: [
      {
        title: "Web app security review",
        domain: "Cyber Security Specialist",
        detail: "Harbor & Co · Review before a public launch.",
        mark: "HC",
        skills: ["Application security", "OWASP", "Code review", "Reporting"],
        price: "$6,000 budget",
        time: "2 weeks",
      },
      {
        title: "Cloud hardening",
        domain: "Cyber Security Specialist",
        detail: "Northwind Labs · Cloud and access review.",
        mark: "NL",
        skills: ["Cloud security", "IAM", "Access review", "Hardening"],
        price: "$7,500 budget",
        time: "3 weeks",
      },
      {
        title: "Vulnerability assessment",
        domain: "Cyber Security Specialist",
        detail: "Lumen Pay · Assessment of a payments app.",
        mark: "LP",
        skills: ["Vulnerability assessment", "Payments apps", "Remediation", "Reporting"],
        price: "$8,500 budget",
        time: "3 weeks",
      },
      {
        title: "Identity review",
        domain: "Cyber Security Specialist",
        detail: "Fieldnote · Sign-in and permissions review.",
        mark: "FN",
        skills: ["Identity", "Permissions", "Sign-in review", "Access control"],
        price: "$5,500 budget",
        time: "2 weeks",
      },
      {
        title: "Risk assessment",
        domain: "Cyber Security Specialist",
        detail: "Kite Health · Control review for a product team.",
        mark: "KH",
        skills: ["Risk assessment", "Controls", "Product security", "Reporting"],
        price: "$6,200 budget",
        time: "3 weeks",
      },
    ],
  },
];

export const moreResults: Record<string, ResultCard[]> = {
  "software-project": [
    {
      title: "Nora Blake",
      domain: "Software Engineer",
      detail: "Ships tested web features on a weekly cadence.",
      mark: "NB",
      skills: ["React", "TypeScript", "Testing", "Delivery"],
      price: "$88/hour",
      time: "Starts in 4 days · 6 weeks",
    },
    {
      title: "Mateo Cruz",
      domain: "Software Engineer",
      detail: "Builds product features across web and API.",
      mark: "MC",
      skills: ["React", "APIs", "TypeScript", "Product delivery"],
      price: "$92/hour",
      time: "Starts next week · 8 weeks",
    },
    {
      title: "Ingrid Solberg",
      domain: "Software Engineer",
      detail: "Platform work for growing product teams.",
      mark: "IS",
      skills: ["Node.js", "PostgreSQL", "Platform engineering", "APIs"],
      price: "$98/hour",
      time: "Starts in 1 week · 10 weeks",
    },
    {
      title: "Ravi Menon",
      domain: "Software Engineer",
      detail: "Connects products to third-party services.",
      mark: "RM",
      skills: ["Integrations", "TypeScript", "REST APIs", "Webhooks"],
      price: "$86/hour",
      time: "Available now · 5 weeks",
    },
  ],
  "landing-page": [
    {
      title: "Leila Osman",
      domain: "Software Engineer",
      detail: "Launch pages for new products.",
      mark: "LO",
      skills: ["Landing pages", "Next.js", "Responsive layout", "Analytics"],
      price: "$2,600 fixed",
      time: "2 weeks",
    },
    {
      title: "Tom Becker",
      domain: "Software Engineer",
      detail: "Campaign pages built to load quickly.",
      mark: "TB",
      skills: ["Campaign pages", "Performance", "Next.js", "Tracking"],
      price: "$2,200 fixed",
      time: "10 days",
    },
    {
      title: "Amira Said",
      domain: "Software Engineer",
      detail: "Brand sites with a simple content model.",
      mark: "AS",
      skills: ["Brand pages", "CMS", "Next.js", "Content modeling"],
      price: "$3,100 fixed",
      time: "3 weeks",
    },
    {
      title: "Chris Dalton",
      domain: "Software Engineer",
      detail: "Signup and pricing pages for SaaS products.",
      mark: "CD",
      skills: ["Signup flows", "Pricing pages", "Forms", "Next.js"],
      price: "$2,900 fixed",
      time: "2–3 weeks",
    },
  ],
  "data-analyst": [
    {
      title: "Noor Alami",
      domain: "Data Analyst",
      detail: "Weekly dashboards for leadership teams.",
      mark: "NA",
      skills: ["Dashboards", "SQL", "Reporting", "Data visualization"],
      price: "$72/hour",
      time: "Starts in 3 days · 4 weeks",
    },
    {
      title: "Peter Lang",
      domain: "Data Analyst",
      detail: "Funnel and cohort analysis.",
      mark: "PL",
      skills: ["Funnels", "Cohorts", "SQL", "Growth analytics"],
      price: "$78/hour",
      time: "Starts next week · 3 weeks",
    },
    {
      title: "Yuki Tanaka",
      domain: "Data Analyst",
      detail: "Warehouse models the team can reuse.",
      mark: "YT",
      skills: ["SQL", "Data modeling", "Warehouses", "dbt"],
      price: "$90/hour",
      time: "Starts in 1 week · 5 weeks",
    },
    {
      title: "Sara Iqbal",
      domain: "Data Analyst",
      detail: "KPI packs for operations teams.",
      mark: "SI",
      skills: ["KPI design", "SQL", "Operational reporting", "Dashboards"],
      price: "$68/hour",
      time: "Available now · 3 weeks",
    },
  ],
  "cyber-security": [
    {
      title: "Lena Petrova",
      domain: "Cyber Security Specialist",
      detail: "Reviews web apps before launch.",
      mark: "LP",
      skills: ["Application security", "OWASP", "Code review", "Reporting"],
      price: "$125/hour",
      time: "Starts in 1 week · 2 weeks",
    },
    {
      title: "Adam Okeke",
      domain: "Cyber Security Specialist",
      detail: "Cloud access and identity reviews.",
      mark: "AO",
      skills: ["Cloud security", "IAM", "Access review", "Hardening"],
      price: "$135/hour",
      time: "Starts in 5 days · 3 weeks",
    },
    {
      title: "Mina Farooq",
      domain: "Cyber Security Specialist",
      detail: "Vulnerability assessments with a fix list.",
      mark: "MF",
      skills: ["Vulnerability assessment", "Scanning", "Remediation", "Web apps"],
      price: "$4,800 fixed",
      time: "2 weeks",
    },
    {
      title: "Hugo Laurent",
      domain: "Cyber Security Specialist",
      detail: "Risk reviews for product teams.",
      mark: "HL",
      skills: ["Risk review", "Controls", "Assessment", "Reporting"],
      price: "$118/hour",
      time: "Starts next week · 3 weeks",
    },
  ],
  "job-software": [
    {
      title: "Partner portal",
      domain: "Software Engineer",
      detail: "Harbor & Co · Portal for external partners.",
      mark: "HC",
      skills: ["React", "APIs", "Auth", "TypeScript"],
      price: "$14,000 budget",
      time: "7 weeks",
    },
    {
      title: "Admin console",
      domain: "Software Engineer",
      detail: "Northwind Labs · Internal admin tools.",
      mark: "NL",
      skills: ["Admin UI", "TypeScript", "APIs", "PostgreSQL"],
      price: "$10,500 budget",
      time: "5 weeks",
    },
    {
      title: "Notification service",
      domain: "Software Engineer",
      detail: "Lumen Pay · Email and in-app alerts.",
      mark: "LP",
      skills: ["Node.js", "APIs", "Messaging", "TypeScript"],
      price: "$9,000 budget",
      time: "4 weeks",
    },
    {
      title: "Search rebuild",
      domain: "Software Engineer",
      detail: "Fieldnote · Faster product search.",
      mark: "FN",
      skills: ["Search", "APIs", "React", "Performance"],
      price: "$13,000 budget",
      time: "6 weeks",
    },
  ],
  "job-landing": [
    {
      title: "Feature launch page",
      domain: "Software Engineer",
      detail: "Brightpath · Page for a feature release.",
      mark: "BP",
      skills: ["Landing pages", "Next.js", "Analytics", "Responsive design"],
      price: "$2,400 budget",
      time: "10 days",
    },
    {
      title: "Webinar signup page",
      domain: "Software Engineer",
      detail: "Alto Studio · Registration page for a webinar.",
      mark: "AS",
      skills: ["Forms", "Landing pages", "Tracking", "Next.js"],
      price: "$1,800 budget",
      time: "1 week",
    },
    {
      title: "Trial start page",
      domain: "Software Engineer",
      detail: "Parcel · Page that starts a product trial.",
      mark: "PA",
      skills: ["Signup flows", "Next.js", "Forms", "Analytics"],
      price: "$3,200 budget",
      time: "2 weeks",
    },
    {
      title: "Careers landing page",
      domain: "Software Engineer",
      detail: "Forum North · Hiring page for open roles.",
      mark: "FN",
      skills: ["Marketing pages", "Content layout", "Next.js", "Forms"],
      price: "$2,600 budget",
      time: "2 weeks",
    },
  ],
  "job-data": [
    {
      title: "Board metrics pack",
      domain: "Data Analyst",
      detail: "Harbor & Co · Monthly board reporting.",
      mark: "HC",
      skills: ["Dashboards", "SQL", "Executive reporting", "Data visualization"],
      price: "$7,200 budget",
      time: "4 weeks",
    },
    {
      title: "Retention study",
      domain: "Data Analyst",
      detail: "Northwind Labs · Why customers stay or leave.",
      mark: "NL",
      skills: ["Retention", "Cohorts", "SQL", "Reporting"],
      price: "$5,400 budget",
      time: "3 weeks",
    },
    {
      title: "Finance metrics model",
      domain: "Data Analyst",
      detail: "Lumen Pay · Shared model for finance KPIs.",
      mark: "LP",
      skills: ["Data modeling", "SQL", "Finance metrics", "Warehouses"],
      price: "$8,800 budget",
      time: "5 weeks",
    },
    {
      title: "Weekly ops report",
      domain: "Data Analyst",
      detail: "Kite Health · A report the ops team can rerun.",
      mark: "KH",
      skills: ["Operational reporting", "SQL", "KPI design", "Dashboards"],
      price: "$4,200 budget",
      time: "3 weeks",
    },
  ],
  "job-security": [
    {
      title: "Launch security check",
      domain: "Cyber Security Specialist",
      detail: "Harbor & Co · Check before a public release.",
      mark: "HC",
      skills: ["Application security", "OWASP", "Code review", "Reporting"],
      price: "$5,800 budget",
      time: "2 weeks",
    },
    {
      title: "Access review",
      domain: "Cyber Security Specialist",
      detail: "Northwind Labs · Who can reach production.",
      mark: "NL",
      skills: ["IAM", "Access review", "Cloud security", "Reporting"],
      price: "$6,400 budget",
      time: "2 weeks",
    },
    {
      title: "Payments app assessment",
      domain: "Cyber Security Specialist",
      detail: "Lumen Pay · Assessment of the checkout flow.",
      mark: "LP",
      skills: ["Vulnerability assessment", "Payments apps", "Remediation", "Reporting"],
      price: "$9,000 budget",
      time: "3 weeks",
    },
    {
      title: "Control review",
      domain: "Cyber Security Specialist",
      detail: "Kite Health · Review of product security controls.",
      mark: "KH",
      skills: ["Risk assessment", "Controls", "Product security", "Reporting"],
      price: "$6,800 budget",
      time: "3 weeks",
    },
  ],
};

const copy: Record<
  Intent,
  { prompts: PromptMatch[]; emptyNote: string }
> = {
  hire: {
    prompts: hirePrompts,
    emptyNote:
      "Pick a prompt below. I can match a software project, a landing page, a data analyst, or a cyber security specialist.",
  },
  apply: {
    prompts: jobPrompts,
    emptyNote:
      "Pick a prompt below. I can show software projects, landing page jobs, data analyst work, or cyber security roles.",
  },
};

export function promptsFor(intent: Intent) {
  return copy[intent].prompts;
}

export function emptyNoteFor(intent: Intent) {
  return copy[intent].emptyNote;
}

export const demoEmail = "demo@manageaze.com";
export const demoPassword = "Manageaze123";

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function loginHref(kind: "profile" | "job", title: string) {
  const base = kind === "profile" ? "/profiles" : "/jobs";
  return `/login?next=${encodeURIComponent(`${base}/${slugify(title)}`)}`;
}

export function seeMoreHref(intent: Intent, promptId: string) {
  const kind = intent === "hire" ? "profiles" : "jobs";
  return `/login?next=${encodeURIComponent(`/browse/${kind}/${promptId}`)}`;
}

export function safeNext(value: string | null) {
  if (!value) return null;
  if (/^\/(profiles|jobs)\/[a-z0-9-]+$/.test(value)) return value;
  if (/^\/browse\/(profiles|jobs)\/[a-z0-9-]+$/.test(value)) return value;
  return null;
}

function cardsFor(kind: "profile" | "job") {
  const lists = kind === "profile" ? hirePrompts : jobPrompts;
  return lists.flatMap((prompt) => [
    ...prompt.results,
    ...(moreResults[prompt.id] ?? []),
  ]);
}

export function findPrompt(kind: "profile" | "job", id: string) {
  const lists = kind === "profile" ? hirePrompts : jobPrompts;
  return lists.find((prompt) => prompt.id === id);
}

export function listForPrompt(kind: "profile" | "job", id: string) {
  const prompt = findPrompt(kind, id);
  if (!prompt) return [];
  return [...prompt.results, ...(moreResults[prompt.id] ?? [])];
}

export function findResult(kind: "profile" | "job", id: string) {
  return cardsFor(kind).find((result) => slugify(result.title) === id);
}

export function resultParams(kind: "profile" | "job") {
  return cardsFor(kind).map((result) => ({ id: slugify(result.title) }));
}

export function matchPrompt(text: string, intent: Intent) {
  const list = promptsFor(intent);
  const query = text.toLowerCase();

  if (query.includes("land")) {
    return list.find((prompt) => prompt.id.includes("landing"));
  }

  if (query.includes("data") || query.includes("analy")) {
    return list.find((prompt) => prompt.id.includes("data"));
  }

  if (query.includes("cyber") || query.includes("secur")) {
    return list.find(
      (prompt) => prompt.id.includes("cyber") || prompt.id.includes("security"),
    );
  }

  if (
    query.includes("software") ||
    query.includes("project") ||
    query.includes("app")
  ) {
    return list.find((prompt) => prompt.id.includes("software"));
  }

  return undefined;
}
