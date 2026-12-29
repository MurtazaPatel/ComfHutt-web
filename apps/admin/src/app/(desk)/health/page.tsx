"use client";

import { Page, Section, Show, Stat, Stats } from "@/components/ui";
import { useApi } from "@/lib/api";
import { atTime, capital, count, percent } from "@/lib/words";
import { Alerts, type Alert } from "@/components/Alerts";

interface Health {
  server: { build: string | null; started_at: string; ai: { ready: boolean; provider: string; answering: number; waiting: number; places: number }; copies: number | null };
  database: { answers: boolean; ms: number; bytes: number | null };
  traffic?: { requests: number; errors: number; p50_ms: number | null; p95_ms: number | null; minutes: number };
  sites?: { name: string; answers: boolean; ms: number | null; status: number | null; at: string }[];
  last_action_at?: string | null; last_question_at?: string | null;
  settings_read_at: string | null;
  last_run: { status: string; started_at: string; finished_at: string | null; failed: number | null } | null;
  alerts: Alert[];
}
const size = (bytes: number | null) => (bytes === null ? "Not known" : bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(1)} GB` : `${Math.round(bytes / 1024 ** 2)} MB`);

const Light = ({ on }: { on: boolean }) => <span className={`flex items-center gap-2.5 ${on ? "" : "text-danger"}`}><i aria-hidden className={`size-2.5 rounded-full ${on ? "bg-green-mid" : "bg-danger"}`} />{on ? "Yes" : "No"}</span>;

export default function HealthPage() {
  const health = useApi<Health>("/health", 30_000);
  return (
    <Page title="Health" lead="Read again every 30 seconds.">
      <Show of={health}>{({ server, database, settings_read_at, last_run, alerts, traffic, sites, last_action_at, last_question_at }) => (<>
        <Alerts alerts={alerts} />
        <h2 className="pt-2 text-[16px] font-semibold tracking-[-0.015em]">What visitors get</h2>
        <Stats>
          {sites?.map((s) => <Stat key={s.name} label={`${s.name} answers`} value={<Light on={s.answers} />} note={`${s.ms === null ? "No answer" : `${count(s.ms)} ms`}${s.status && !s.answers ? `, code ${s.status}` : ""}, looked ${atTime(s.at)}`} />)}
          <Stat label="Last move on the site" value={last_action_at ? atTime(last_action_at) : "Not known"} /><Stat label="Last question in the chat" value={last_question_at ? atTime(last_question_at) : "Not known"} />
        </Stats>
        {traffic && <><h2 className="pt-2 text-[16px] font-semibold tracking-[-0.015em]">Requests, last {traffic.minutes < 60 ? `${count(traffic.minutes)} minutes` : "hour"}</h2>
          <Stats>
            <Stat label="Requests" value={count(traffic.requests)} note="To this copy of the server only" />
            <Stat label="Server errors" value={<span className={traffic.errors > 0 ? "text-danger" : ""}>{count(traffic.errors)}</span>} note={traffic.requests > 0 ? `${percent(traffic.errors, traffic.requests)} of requests` : undefined} />
            <Stat label="Half answered within" value={traffic.p50_ms === null ? "Not known" : `${count(traffic.p50_ms)} ms`} note="Chat answers are not in it" /><Stat label="19 of 20 answered within" value={traffic.p95_ms === null ? "Not known" : `${count(traffic.p95_ms)} ms`} />
          </Stats></>}
        <h2 className="pt-2 text-[16px] font-semibold tracking-[-0.015em]">Database</h2>
        <Stats>
          <Stat label="Answers" value={<Light on={database.answers} />} /><Stat label="Time to answer" value={`${count(database.ms)} ms`} /><Stat label="Size" value={size(database.bytes)} />
        </Stats>
        <h2 className="pt-2 text-[16px] font-semibold tracking-[-0.015em]">Server and AI</h2>
        <Stats>
          <Stat label="Server build" value={<span className="break-all" title={server.build ?? undefined}>{server.build?.slice(0, 8) ?? "Not known"}</span>} />
          <Stat label="Server running since" value={atTime(server.started_at)} />
          <Stat label="AI ready" value={<Light on={server.ai.ready} />} />
          <Stat label="AI provider" value={<span className="break-words">{server.ai.provider || "Not known"}</span>} />
          <Stat label="AI answering now" value={`${count(server.ai.answering)} of ${count(server.ai.places)}`} note="places in use" />
          <Stat label="Waiting for the AI" value={count(server.ai.waiting)} />
          <Stat label="Settings read at" value={settings_read_at ? atTime(settings_read_at) : "Never"} />
          <Stat label="Last grading run" value={last_run ? capital(last_run.status) : "Not known"}
            note={last_run && `Started ${atTime(last_run.started_at)}. ${last_run.finished_at ? `Finished ${atTime(last_run.finished_at)}. ` : ""}Failed projects: ${count(last_run.failed)}`} />
        </Stats>
      </>)}</Show>
      <Section title="Not watched yet">
        <ul className="list-disc space-y-1 pl-5 text-[14px]">
          <li>Backups: Azure makes them every day and keeps them for 35 days. Look in the Azure portal, at the database.</li>
          <li>The AI provider&apos;s own quota: look in the Azure portal.</li>
          <li>Website builds: look in Vercel.</li>
          <li>The nightly record collection: it runs in Azure and reports by email. This page cannot see it.</li>
        </ul>
      </Section>
    </Page>
  );
}
