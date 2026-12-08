import type { GradePayload } from "../../lib/fg1/types";
import { formatDate } from "./format";
import NotifyForm from "./NotifyForm";
import type { NotifySubmit } from "./NotifyForm";

export interface NotGradedViewProps {
  payload: GradePayload;
  onSubmitNotify: NotifySubmit;
  onNotify?: (projectId?: string) => void;
  className?: string;
}

export function NotGradedView({
  payload,
  onSubmitNotify,
  onNotify,
  className = "",
}: NotGradedViewProps) {
  const { project } = payload;
  const location = [project.area, project.district].filter(Boolean).join(", ");

  return (
    <section aria-label="Project not graded yet" className={`bg-crux-bg-primary px-5 py-8 text-crux-text-primary sm:px-8 ${className}`}>
      <div className="mx-auto max-w-2xl">
        <span className="crux-chip">CRUX Preview</span>
        <h1 className="t-h3 mt-5">Not graded yet</h1>
        <p className="t-lead mt-4 max-w-[60ch] text-crux-text-secondary">
          {payload.not_graded_reason ??
            "We don’t have enough verified records to publish a useful grade for this project yet."}
        </p>

        <section className="surface-card mt-6 p-5 sm:p-6" aria-labelledby="not-graded-project">
          <h2 id="not-graded-project" className="text-lg font-semibold">
            {project.name || "Project identity unavailable"}
          </h2>
          <dl className="mt-4 space-y-3 text-sm leading-6">
            {project.promoter_name && (
              <div>
                <dt className="text-crux-text-muted">Builder</dt>
                <dd>{project.promoter_name}</dd>
              </div>
            )}
            {location && (
              <div>
                <dt className="text-crux-text-muted">Location</dt>
                <dd>{location}</dd>
              </div>
            )}
            {project.rera_registration && (
              <div>
                <dt className="text-crux-text-muted">GujRERA registration</dt>
                <dd className="t-num break-words">{project.rera_registration}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="surface-card mt-5 p-5 sm:p-6" aria-labelledby="notify-title">
          <h2 id="notify-title" className="text-lg font-semibold">
            Keep this project on your list
          </h2>
          <p className="mt-2 text-sm leading-6 text-crux-text-secondary">
            Save a notify request and we’ll keep your email private.
          </p>
          <NotifyForm
            className="mt-5"
            projectId={project.project_id}
            onSubmit={onSubmitNotify}
            onNotify={onNotify}
          />
        </section>

        <p className="mt-5 text-sm text-crux-text-secondary">
          Records last checked {formatDate(payload.records_checked_at)}
        </p>
      </div>
    </section>
  );
}

export default NotGradedView;
