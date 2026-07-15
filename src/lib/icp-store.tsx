import { createContext, useContext, useRef, useState, type ReactNode } from "react";

/**
 * Shared ICP + team data so both the Ideal Customers page and the
 * Top Funnel search wizard read the same list. Demo only - session state.
 */

export type Person = { id: string; name: string };

export const TEAM: Person[] = [
  { id: "p1", name: "Alex Carmel" },
  { id: "p2", name: "Dana Roth" },
  { id: "p3", name: "Sam Okoro" },
  { id: "p4", name: "Priya Nair" },
  { id: "p5", name: "Tom Bennett" },
];

// The signed-in demo user (matches the profile "Alex" in demo-store).
export const CURRENT_USER_ID = "p1";

export const personName = (id: string) => TEAM.find((p) => p.id === id)?.name ?? id;
export const initials = (name: string) =>
  name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export type ICP = {
  id: string;
  name: string;
  description: string;
  industry: string;
  size: string;
  locations: string[];
  titles: string[];
  notes: string[];
  assigned: string[];
};

const INITIAL: ICP[] = [
  {
    id: "icp1",
    name: "Recruiting & Staffing Firms",
    description: "Our bread and butter - agencies placing senior roles and hiring fast.",
    industry: "Recruiting & staffing",
    size: "50–200 employees",
    locations: ["United Kingdom", "Ireland", "Netherlands"],
    titles: ["Head of Talent", "VP People", "Managing Director"],
    notes: ["Reacts well to time-to-hire and quality-of-hire angles."],
    assigned: ["p1", "p2"],
  },
  {
    id: "icp2",
    name: "Scaling Tech Startups",
    description: "Series A–B software companies building out their first sales team.",
    industry: "B2B SaaS",
    size: "20–100 employees",
    locations: ["United States", "Germany"],
    titles: ["Head of Sales", "Founder / CEO"],
    notes: ["Best after a funding announcement - hiring urgency is high."],
    assigned: ["p3"],
  },
];

type Ctx = {
  icps: ICP[];
  addIcp: (icp: Omit<ICP, "id">) => ICP;
  updateIcp: (id: string, patch: Partial<ICP>) => void;
  removeIcp: (id: string) => void;
};

const IcpContext = createContext<Ctx | null>(null);

export function IcpProvider({ children }: { children: ReactNode }) {
  const [icps, setIcps] = useState<ICP[]>(INITIAL);
  const idRef = useRef(1);

  const addIcp = (icp: Omit<ICP, "id">) => {
    const created: ICP = { ...icp, id: `new-${idRef.current++}` };
    setIcps((prev) => [...prev, created]);
    return created;
  };

  const updateIcp = (id: string, patch: Partial<ICP>) =>
    setIcps((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const removeIcp = (id: string) => setIcps((prev) => prev.filter((i) => i.id !== id));

  return (
    <IcpContext.Provider value={{ icps, addIcp, updateIcp, removeIcp }}>
      {children}
    </IcpContext.Provider>
  );
}

export function useIcps() {
  const ctx = useContext(IcpContext);
  if (!ctx) throw new Error("useIcps must be used within IcpProvider");
  return ctx;
}
