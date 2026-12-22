export type Plan = {
  name: string;
  price: string;
  unit?: string;
  /** Tax qualifier rendered beside the price, e.g. "excl. VAT". */
  taxNote?: string;
  note: string;
  features: readonly string[];
  featured?: boolean;
};

/**
 * Web, app and hosting prices are placeholders until the owner confirms real
 * figures. AI prices are indicative South African market starting points in ZAR.
 */
export const plans: readonly Plan[] = [
  {
    name: "Starter site",
    price: "£X",
    note: "A fast, polished site to get you online.",
    features: [
      "Up to 5 pages",
      "Responsive, accessible design",
      "Basic on-page SEO",
      "Contact form",
    ],
  },
  {
    name: "Growth",
    price: "£X",
    note: "Custom site or app with integrations.",
    features: [
      "Custom design and build",
      "Integrations and automation",
      "Google Ads landing pages",
      "Analytics set up",
    ],
    featured: true,
  },
  {
    name: "Hosting",
    price: "£X",
    unit: "/mo",
    note: "Managed hosting, backups and monitoring.",
    features: [
      "Managed deployments and SSL",
      "Uptime monitoring",
      "Regular backups",
      "Security updates",
    ],
  },
  {
    name: "AI Starter",
    price: "R9,500",
    taxNote: "excl. VAT",
    note: "Automate one or two painful processes.",
    features: [
      "Process audit and quick-win report",
      "Up to 2 automated workflows",
      "Connected to your existing tools",
      "Staff walkthrough",
    ],
  },
  {
    name: "AI Business",
    price: "R35,000",
    taxNote: "excl. VAT",
    note: "A custom AI assistant or automation suite.",
    features: [
      "Custom chatbot or internal assistant",
      "Trained on your documents and data",
      "Website, WhatsApp or CRM integration",
      "Human hand-off and guardrails",
    ],
    featured: true,
  },
  {
    name: "AI Partner",
    price: "R6,500",
    unit: "/mo",
    taxNote: "excl. VAT",
    note: "Ongoing AI automation, monitoring and new builds.",
    features: [
      "Monthly automation improvements",
      "Monitoring and usage reporting",
      "Priority support",
      "AI usage costs reviewed monthly",
    ],
  },
];

export const faqs = [
  {
    q: "How is a project priced?",
    a: "Fixed-scope projects get a fixed quote after a short discovery call. Hosting is billed monthly.",
  },
  {
    q: "What currency are AI prices in?",
    a: "South African rand (ZAR), excluding VAT. They are starting points: your quote depends on scope, integrations and data. Third-party AI usage fees are billed at cost.",
  },
  {
    q: "Can I pay in stages?",
    a: "Yes. We agree milestones up front and invoice as each one is delivered.",
  },
  {
    q: "Do you offer ongoing support?",
    a: "Yes. Hosting plans include a named contact, and we can agree a support retainer for changes.",
  },
] as const;
