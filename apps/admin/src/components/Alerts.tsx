import { Say } from "./ui";

export interface Alert { id: string; level: "act" | "watch"; text: string }
export const Alerts = ({ alerts }: { alerts: Alert[] }) => (alerts.length === 0 ? <Say>Nothing needs you right now.</Say>
  : <ul className="space-y-2" aria-label="What needs attention">{alerts.map((a) => <li key={a.id}><Say tone={a.level === "act" ? "problem" : "watch"}><strong>{a.level === "act" ? "Act now." : "Watch."}</strong> {a.text}</Say></li>)}</ul>);
