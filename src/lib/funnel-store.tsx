import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Session state for the Top Funnel superpower: leads found by searches,
 * their contacts, and where each one sits in the review flow. Demo only -
 * searches are fake and pull from a canned pool, cycling as needed.
 */

export type LeadLink = { label: string; source: string; url: string };

export type ContactStatus = "pending" | "crm" | "rejected";
export type Contact = {
  id: string;
  name: string;
  title: string;
  linkedin: string;
  email: string;
  phone: string;
  status: ContactStatus;
  rejectReason?: string;
};

export type LeadStatus =
  | "reviewing" // awaiting good fit / not good fit
  | "finding_contacts" // good fit confirmed, contact search running
  | "contacts" // contacts shown, awaiting per-contact decisions
  | "done" // every contact moved to CRM or rejected
  | "rejected"; // marked not a good fit (revertable)

export type Lead = {
  id: string;
  company: string;
  domain: string;
  industry: string;
  size: string;
  location: string;
  score: number;
  summary: string;
  whyNow: string[];
  goodFit: string[];
  downsides: string[];
  links: LeadLink[];
  contacts: Contact[];
  status: LeadStatus;
  assignee: string; // person id - whoever ran the search
  icpName: string; // which profile the search targeted
};

export const CONTACT_REJECT_REASONS = [
  "Wrong role - not the buyer",
  "Too junior to decide",
  "Recently left the company",
  "No verified contact details",
  "Already in our CRM",
];

/* ── Canned lead pool ───────────────────────────────────────────
   Each search takes the next few, restamped with fresh ids. */

type LeadSeed = Omit<Lead, "id" | "status" | "assignee" | "icpName" | "contacts"> & {
  contacts: Omit<Contact, "id" | "status">[];
};

const LEAD_POOL: LeadSeed[] = [
  {
    company: "Harlow & Co.",
    domain: "harlowco.uk",
    industry: "Recruiting & staffing",
    size: "80 employees",
    location: "London, UK",
    score: 92,
    summary:
      "Boutique recruiting firm specialising in senior commercial roles. Growing fast off the back of a fresh funding round and visibly straining to keep up with new mandates.",
    whyNow: [
      "Raised a £8M Series A three weeks ago - explicit plan to double placements this year",
      "Posted 6 senior mandates in the last 30 days, twice their usual pace",
      "Just hired a Head of Delivery, a classic sign they're fixing capacity before scaling",
    ],
    goodFit: [
      "Right in the recruiting & staffing sweet spot, at the size where tooling decisions happen fast",
      "Time-to-hire is their public pitch to clients - exactly the angle that converts for you",
      "Fresh capital means budget is available now, not next fiscal year",
    ],
    downsides: [
      "Boutique culture - may resist anything that feels like process overhead",
      "A new Head of Delivery could freeze tool decisions until they settle in",
    ],
    links: [
      { label: "Series A announcement", source: "TechCrunch", url: "https://techcrunch.com/harlow-co-series-a" },
      { label: "Company page - hiring surge", source: "LinkedIn", url: "https://www.linkedin.com/company/harlow-co" },
      { label: "Open senior mandates", source: "Careers page", url: "https://harlowco.uk/careers" },
      { label: "Funding profile", source: "Crunchbase", url: "https://www.crunchbase.com/organization/harlow-co" },
    ],
    contacts: [
      {
        name: "Dana Levin",
        title: "Head of Talent",
        linkedin: "https://www.linkedin.com/in/dana-levin",
        email: "dana.levin@harlowco.uk",
        phone: "+44 20 7946 0301",
      },
      {
        name: "Marcus Webb",
        title: "Managing Director",
        linkedin: "https://www.linkedin.com/in/marcus-webb",
        email: "m.webb@harlowco.uk",
        phone: "+44 20 7946 0322",
      },
    ],
  },
  {
    company: "Atlas Partners",
    domain: "atlaspartners.ie",
    industry: "Executive search",
    size: "120 employees",
    location: "Dublin, Ireland",
    score: 86,
    summary:
      "Executive search firm expanding beyond Ireland. Opening a Rotterdam office and publicly talking about scaling delivery without diluting quality.",
    whyNow: [
      "Opened a Rotterdam office last month - first expansion outside Ireland",
      "Job postings up 40% quarter over quarter across research and delivery roles",
      "Managing Partner posted about 'scaling search without losing rigour' - a tooling conversation waiting to happen",
    ],
    goodFit: [
      "Expansion moments are when search firms re-evaluate their stack",
      "At 120 people they have real budget and a delivery team to equip",
      "Ireland + Netherlands footprint matches your core geography",
    ],
    downsides: [
      "Executive search can be conservative - long evaluation cycles",
      "Expansion costs may crowd out new tooling spend this quarter",
    ],
    links: [
      { label: "Rotterdam office opening", source: "Irish Times", url: "https://www.irishtimes.com/business/atlas-partners-rotterdam" },
      { label: "Managing Partner on scaling", source: "LinkedIn", url: "https://www.linkedin.com/company/atlas-partners-ie" },
      { label: "Hiring trends", source: "Careers page", url: "https://atlaspartners.ie/careers" },
    ],
    contacts: [
      {
        name: "Siobhan Kelly",
        title: "Managing Partner",
        linkedin: "https://www.linkedin.com/in/siobhan-kelly",
        email: "siobhan.kelly@atlaspartners.ie",
        phone: "+353 1 662 0140",
      },
      {
        name: "Pieter de Vries",
        title: "Head of Rotterdam Office",
        linkedin: "https://www.linkedin.com/in/pieter-de-vries",
        email: "p.devries@atlaspartners.ie",
        phone: "+31 10 313 0455",
      },
      {
        name: "Aoife Brennan",
        title: "Director of Research",
        linkedin: "https://www.linkedin.com/in/aoife-brennan",
        email: "a.brennan@atlaspartners.ie",
        phone: "+353 1 662 0157",
      },
    ],
  },
  {
    company: "Northwind Group",
    domain: "northwindgroup.co.uk",
    industry: "Staffing & workforce",
    size: "150 employees",
    location: "Manchester, UK",
    score: 81,
    summary:
      "Mid-size staffing group that just landed three enterprise accounts. Their delivery team is hiring fast and their current ATS is visibly creaking.",
    whyNow: [
      "Announced 3 new enterprise clients in a single press release last week",
      "Hiring 4 recruiters and a delivery manager right now",
      "Their careers site runs on a legacy ATS - strong signal the stack is due an upgrade",
    ],
    goodFit: [
      "Enterprise client wins put immediate pressure on speed and reporting - your strongest story",
      "150 people is the top of your sweet spot with real seat count",
      "Manchester base fits your UK-first coverage",
    ],
    downsides: [
      "Recently went quiet on a previous deal - may need a fresh angle to re-engage",
      "Procurement gets heavier at this size; expect security review",
    ],
    links: [
      { label: "Enterprise wins press release", source: "PR Newswire", url: "https://www.prnewswire.com/northwind-group-enterprise" },
      { label: "Open roles - delivery team", source: "LinkedIn", url: "https://www.linkedin.com/company/northwind-group" },
      { label: "Tech stack snapshot", source: "BuiltWith", url: "https://builtwith.com/northwindgroup.co.uk" },
    ],
    contacts: [
      {
        name: "Priya Shah",
        title: "Chief Operating Officer",
        linkedin: "https://www.linkedin.com/in/priya-shah",
        email: "priya.shah@northwindgroup.co.uk",
        phone: "+44 161 850 2210",
      },
      {
        name: "Tom Gallagher",
        title: "Head of Recruitment Operations",
        linkedin: "https://www.linkedin.com/in/tom-gallagher",
        email: "t.gallagher@northwindgroup.co.uk",
        phone: "+44 161 850 2234",
      },
    ],
  },
  {
    company: "Beacon Search",
    domain: "beaconsearch.nl",
    industry: "Recruiting & staffing",
    size: "60 employees",
    location: "Amsterdam, Netherlands",
    score: 84,
    summary:
      "Amsterdam recruiting firm with a brand-new VP People who has been openly posting about time-to-hire pain. Small enough to move quickly on a decision.",
    whyNow: [
      "New VP People started six weeks ago - new leaders buy tools in their first quarter",
      "VP posted twice on LinkedIn about time-to-hire frustrations",
      "Crunchbase shows a funding round in progress",
    ],
    goodFit: [
      "The buyer is already public about the exact pain you solve",
      "60 people means a short decision chain - could close inside a month",
      "Netherlands is a core market in your ICP",
    ],
    downsides: [
      "Funding not yet confirmed - budget could be tight until it lands",
      "Smaller team means a smaller initial contract",
    ],
    links: [
      { label: "VP People on time-to-hire", source: "LinkedIn", url: "https://www.linkedin.com/company/beacon-search" },
      { label: "Funding round (in progress)", source: "Crunchbase", url: "https://www.crunchbase.com/organization/beacon-search" },
      { label: "Company overview", source: "Website", url: "https://beaconsearch.nl/about" },
    ],
    contacts: [
      {
        name: "Femke Jansen",
        title: "VP People",
        linkedin: "https://www.linkedin.com/in/femke-jansen",
        email: "femke@beaconsearch.nl",
        phone: "+31 20 240 4410",
      },
      {
        name: "Lucas Meijer",
        title: "Founder & CEO",
        linkedin: "https://www.linkedin.com/in/lucas-meijer",
        email: "lucas@beaconsearch.nl",
        phone: "+31 20 240 4401",
      },
    ],
  },
  {
    company: "Fairwind Labs",
    domain: "fairwindlabs.com",
    industry: "B2B SaaS",
    size: "45 employees",
    location: "Berlin, Germany",
    score: 78,
    summary:
      "Series A logistics-software startup building its first real sales team. The founder has publicly committed to a go-to-market push this year.",
    whyNow: [
      "Closed a $12M Series A five weeks ago",
      "First-ever Head of Sales job post went live this month",
      "Founder announced a GTM push in the funding coverage",
    ],
    goodFit: [
      "First sales team means no incumbent tool to displace",
      "Founder-led deals move fast when the story lands",
      "Matches your scaling-startup profile: Series A-B, 20-100 people",
    ],
    downsides: [
      "No sales leader in seat yet - may want to wait for the hire",
      "Outside your strongest vertical, so expect a lower reply rate",
    ],
    links: [
      { label: "Series A coverage", source: "Sifted", url: "https://sifted.eu/articles/fairwind-labs-series-a" },
      { label: "Head of Sales opening", source: "LinkedIn", url: "https://www.linkedin.com/company/fairwind-labs" },
      { label: "Funding profile", source: "Crunchbase", url: "https://www.crunchbase.com/organization/fairwind-labs" },
    ],
    contacts: [
      {
        name: "Jonas Richter",
        title: "Founder & CEO",
        linkedin: "https://www.linkedin.com/in/jonas-richter",
        email: "jonas@fairwindlabs.com",
        phone: "+49 30 5557 8801",
      },
      {
        name: "Elena Fischer",
        title: "Chief of Staff",
        linkedin: "https://www.linkedin.com/in/elena-fischer",
        email: "elena@fairwindlabs.com",
        phone: "+49 30 5557 8814",
      },
    ],
  },
  {
    company: "Sable & Finch",
    domain: "sableandfinch.co.uk",
    industry: "Recruiting boutique",
    size: "35 employees",
    location: "Bristol, UK",
    score: 74,
    summary:
      "Specialist finance-recruiting boutique with more mandates than hands. A partner has been posting about capacity limits - a quiet buying signal.",
    whyNow: [
      "Two senior mandates added this month on a team of 35",
      "Partner posted about turning work away for lack of capacity",
      "No dedicated ops hire - tooling is the likely fix before headcount",
    ],
    goodFit: [
      "Capacity pain without budget for headcount is your best entry story",
      "Boutiques decide quickly - one partner conversation can close it",
      "UK base, recruiting vertical - squarely in ICP",
    ],
    downsides: [
      "Below your usual size floor - watch for churn risk",
      "Small contract; better as a fast logo than a revenue anchor",
    ],
    links: [
      { label: "Partner on capacity limits", source: "LinkedIn", url: "https://www.linkedin.com/company/sable-finch" },
      { label: "Live mandates", source: "Website", url: "https://sableandfinch.co.uk/roles" },
    ],
    contacts: [
      {
        name: "Oliver Finch",
        title: "Founding Partner",
        linkedin: "https://www.linkedin.com/in/oliver-finch",
        email: "oliver@sableandfinch.co.uk",
        phone: "+44 117 332 0190",
      },
    ],
  },
  {
    company: "Quarry Analytics",
    domain: "quarryanalytics.com",
    industry: "B2B SaaS",
    size: "90 employees",
    location: "Austin, US",
    score: 76,
    summary:
      "Data-tooling company that just hired a CRO and is doubling its sales team. Classic land-and-expand moment for anything that makes reps faster.",
    whyNow: [
      "New CRO announced three weeks ago",
      "Sales headcount doubling per current job boards",
      "Hit a public ARR milestone - scaling pressure is on",
    ],
    goodFit: [
      "New CROs rebuild the GTM stack in their first 90 days",
      "90 people with a real sales org means meaningful seat count",
      "US expansion fits if you want a beachhead account there",
    ],
    downsides: [
      "US timezone and market - thinner coverage from your team",
      "Competitive space; they'll run a bake-off",
    ],
    links: [
      { label: "CRO announcement", source: "Business Wire", url: "https://www.businesswire.com/quarry-analytics-cro" },
      { label: "Sales hiring", source: "LinkedIn", url: "https://www.linkedin.com/company/quarry-analytics" },
      { label: "ARR milestone", source: "Company blog", url: "https://quarryanalytics.com/blog/milestone" },
    ],
    contacts: [
      {
        name: "Rachel Moreno",
        title: "Chief Revenue Officer",
        linkedin: "https://www.linkedin.com/in/rachel-moreno",
        email: "rachel.moreno@quarryanalytics.com",
        phone: "+1 512 555 0164",
      },
      {
        name: "David Park",
        title: "VP Sales Operations",
        linkedin: "https://www.linkedin.com/in/david-park",
        email: "d.park@quarryanalytics.com",
        phone: "+1 512 555 0139",
      },
    ],
  },
  {
    company: "Longmark Staffing",
    domain: "longmarkstaffing.ie",
    industry: "Staffing & workforce",
    size: "200 employees",
    location: "Cork, Ireland",
    score: 71,
    summary:
      "Regional staffing group mid-way through absorbing a smaller rival. Integration pain usually surfaces as a search for one system to rule both teams.",
    whyNow: [
      "Acquired a smaller rival two months ago - teams still on separate systems",
      "New Integration & Ops lead started last month",
      "Glassdoor reviews mention duplicated admin work since the merger",
    ],
    goodFit: [
      "Post-acquisition consolidation is a strong one-vendor moment",
      "200 seats at the top of your range - biggest contract in this batch",
      "Ireland fits your core geography",
    ],
    downsides: [
      "Integration projects slip; timing risk is real",
      "Two cultures, two stacks - longer sales cycle likely",
    ],
    links: [
      { label: "Acquisition announcement", source: "Irish Examiner", url: "https://www.irishexaminer.com/business/longmark-acquisition" },
      { label: "Ops lead hire", source: "LinkedIn", url: "https://www.linkedin.com/company/longmark-staffing" },
      { label: "Employee reviews", source: "Glassdoor", url: "https://www.glassdoor.com/longmark-staffing" },
    ],
    contacts: [
      {
        name: "Ciara O'Donnell",
        title: "Integration & Operations Lead",
        linkedin: "https://www.linkedin.com/in/ciara-odonnell",
        email: "c.odonnell@longmarkstaffing.ie",
        phone: "+353 21 439 0270",
      },
      {
        name: "Brian Murphy",
        title: "Group Managing Director",
        linkedin: "https://www.linkedin.com/in/brian-murphy",
        email: "b.murphy@longmarkstaffing.ie",
        phone: "+353 21 439 0251",
      },
    ],
  },
];

const BATCH_SIZE = 3;

/** Still needs the user's attention (drives the Take Action page + badge). */
export const isLeadOpen = (lead: Lead) =>
  lead.status !== "done" && lead.status !== "rejected";

/* Leads survive reloads via localStorage, same demo-only pattern as
   demo-store. Counters persist too so restamped ids never collide. */
const STORAGE_KEY = "mateos-demo-funnel";

type Persisted = { leads: Lead[]; poolCursor: number; idCounter: number };

function loadPersisted(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p.leads)) {
        return {
          leads: p.leads,
          poolCursor: typeof p.poolCursor === "number" ? p.poolCursor : p.leads.length,
          idCounter: typeof p.idCounter === "number" ? p.idCounter : p.leads.length + 1,
        };
      }
    }
  } catch {
    /* ignore - demo only */
  }
  return { leads: [], poolCursor: 0, idCounter: 1 };
}

type Ctx = {
  leads: Lead[];
  addLeadsFromSearch: (icpName: string, assigneeId: string) => void;
  markGoodFit: (leadId: string) => void;
  revealContacts: (leadId: string) => void;
  markNotFit: (leadId: string) => void;
  revertLead: (leadId: string) => void;
  resolveContact: (
    leadId: string,
    contactId: string,
    status: Exclude<ContactStatus, "pending">,
    rejectReason?: string
  ) => void;
};

const FunnelContext = createContext<Ctx | null>(null);

export function FunnelProvider({ children }: { children: ReactNode }) {
  const [persisted] = useState(loadPersisted);
  const [leads, setLeads] = useState<Lead[]>(persisted.leads);
  const poolCursor = useRef(persisted.poolCursor);
  const idCounter = useRef(persisted.idCounter);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          leads,
          poolCursor: poolCursor.current,
          idCounter: idCounter.current,
        })
      );
    } catch {
      /* ignore - demo only */
    }
  }, [leads]);

  const addLeadsFromSearch = (icpName: string, assigneeId: string) => {
    const batch: Lead[] = [];
    for (let i = 0; i < BATCH_SIZE; i++) {
      const seed = LEAD_POOL[poolCursor.current % LEAD_POOL.length];
      poolCursor.current += 1;
      const leadId = `lead-${idCounter.current++}`;
      batch.push({
        ...seed,
        id: leadId,
        status: "reviewing",
        assignee: assigneeId,
        icpName,
        contacts: seed.contacts.map((c, ci) => ({
          ...c,
          id: `${leadId}-c${ci}`,
          status: "pending",
        })),
      });
    }
    setLeads((prev) => [...prev, ...batch]);
  };

  const setLeadStatus = (leadId: string, status: LeadStatus) =>
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)));

  const markGoodFit = (leadId: string) => setLeadStatus(leadId, "finding_contacts");
  const revealContacts = (leadId: string) => setLeadStatus(leadId, "contacts");
  const markNotFit = (leadId: string) => setLeadStatus(leadId, "rejected");
  const revertLead = (leadId: string) => setLeadStatus(leadId, "reviewing");

  const resolveContact = (
    leadId: string,
    contactId: string,
    status: Exclude<ContactStatus, "pending">,
    rejectReason?: string
  ) =>
    setLeads((prev) =>
      prev.map((l) => {
        if (l.id !== leadId) return l;
        const contacts = l.contacts.map((c) =>
          c.id === contactId ? { ...c, status, rejectReason } : c
        );
        const allResolved = contacts.every((c) => c.status !== "pending");
        return { ...l, contacts, status: allResolved ? "done" : l.status };
      })
    );

  return (
    <FunnelContext.Provider
      value={{
        leads,
        addLeadsFromSearch,
        markGoodFit,
        revealContacts,
        markNotFit,
        revertLead,
        resolveContact,
      }}
    >
      {children}
    </FunnelContext.Provider>
  );
}

export function useFunnel() {
  const ctx = useContext(FunnelContext);
  if (!ctx) throw new Error("useFunnel must be used within FunnelProvider");
  return ctx;
}
