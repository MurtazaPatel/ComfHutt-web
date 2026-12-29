import { Say } from "./ui";

export interface Alert { id: string; level: "act" | "watch"; text: string }
export const Alerts = ({ alerts }: { alerts: Alert[] }) => (alerts.length === 0 ? <p className="flex items-center gap-2.5 text-[14px] text-text-2"><i aria-hidden className="size-2 rounded-full bg-green-mid" />All good. Nothing needs you right now.</p>
  : <ul className="space-y-2" aria-label="What needs attention">{alerts.map((a) => <li key={a.id}><Say tone={a.level === "act" ? "problem" : "watch"}><strong>{a.level === "act" ? "Act now." : "Watch."}</strong> {a.text}</Say></li>)}</ul>);
