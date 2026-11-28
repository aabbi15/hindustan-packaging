import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Container } from "@/components/ui/primitives";
import { site, telHref } from "@/lib/site";

/** The one ink band on a page. Sits inside the container so it never merges with the footer. */
export function QuoteBand({
  title = "Send us your size and quantity",
  body = "Tell us what you need to pack and how many. We will come back with a quote.",
}: {
  title?: string;
  body?: string;
}) {
  return (
    <Container className="pb-12 lg:pb-24">
      <Reveal className="on-ink rounded-card bg-ink px-6 py-10 text-bone sm:px-10 lg:px-14 lg:py-14">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <h2 className="font-heading text-h2">{title}</h2>
            <p className="mt-3 max-w-[56ch] text-bone/80">
              {body}
              {site.replyPromise ? ` We reply ${site.replyPromise}.` : ""}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:col-span-5 lg:justify-end">
            <ButtonLink href="/quote" variant="on-ink" size="lg">
              Get a quote
            </ButtonLink>
            {site.phone ? (
              <a href={telHref(site.phone)} className="inline-flex min-h-11 items-center text-lime underline underline-offset-4">
                Call {site.phone}
              </a>
            ) : (
              <ButtonLink href="/custom-packaging" variant="ghost" size="lg" className="text-bone hover:bg-bone/10">
                Draw your box
              </ButtonLink>
            )}
          </div>
        </div>
      </Reveal>
    </Container>
  );
}
