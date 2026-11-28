import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/cn";
import { PROCESS_STEPS } from "./process";

/**
 * The real five-step ordering sequence, so numbering is allowed here.
 * A dashed line joins the steps the way a fold line joins panels.
 */
export function ProcessList({
  detailed = false,
  reveal = false,
  className,
}: {
  detailed?: boolean;
  /** Steps arrive one by one and the fold line draws across when the list scrolls into view. */
  reveal?: boolean;
  className?: string;
}) {
  const classes = cn("relative grid gap-8", detailed ? "" : "lg:grid-cols-5 lg:gap-6", className);
  const items = (
    <>
      <span
        aria-hidden
        className={cn(
          "fold-line absolute left-[21px] top-3 bottom-3 border-l-[1.5px] border-dashed border-ink/60",
          detailed ? "" : "fold-line-h lg:left-[22px] lg:right-[calc(20%-22px)] lg:bottom-auto lg:top-[22px] lg:border-l-0 lg:border-t-[1.5px]",
        )}
      />
      {PROCESS_STEPS.map((step, i) => (
        <li key={step.id} id={detailed ? step.id : undefined} className={cn("relative scroll-mt-24 pl-16", detailed ? "" : "lg:pl-0 lg:pt-16")}>
          <span
            aria-hidden
            className={cn(
              "absolute left-0 top-0 flex h-11 w-11 items-center justify-center border-[1.5px] border-ink bg-board font-heading text-lg tabular-nums",
            )}
          >
            {i + 1}
          </span>
          <h3 className="font-subheading text-h3">
            <span className="sr-only">Step {i + 1}: </span>
            {step.title}
          </h3>
          <p className="mt-1.5 max-w-[48ch] text-slate">{step.summary}</p>
          {detailed ? (
            <ul className="mt-3 max-w-[60ch] list-disc space-y-1.5 pl-5">
              {step.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </>
  );
  return reveal ? (
    <Reveal as="ol" mode="stagger" className={classes}>
      {items}
    </Reveal>
  ) : (
    <ol className={classes}>{items}</ol>
  );
}
