import { Container, Faq, Points, Section } from "@/components/Layout";
import { PageShell } from "@/components/native/InnerPage";
import type { PageContent, SiteConfig } from "@/lib/content";

/**
 * The methodology guide (/methodology/). The copy agent's words render as they
 * are: body sections in order, the FAQ from the kit, then the page's closing
 * section once at the end by its stable id, with the two authored CTAs under it.
 */
const CLOSING_ID = "run-your-own-numbers";

export default function MethodologyPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const sections = content.sections ?? [];
  const closing = sections.find((section) => section.id === CLOSING_ID);
  const rest = sections.filter((section) => section.id !== CLOSING_ID);
  const primary = (content.ctas ?? []).find((cta) => cta.primary) ?? null;
  const secondary = (content.ctas ?? []).filter((cta) => !cta.primary);
  return (
    <PageShell config={config} title={content.h1} intro={content.heroText}>
      <Container className="hpc-wide">
        <div className="hpc-cols">
          <div className="hpc-prose">
            {rest.map((section) => {
              const items = (section.items ?? section.steps ?? []).map((item) => ({ title: item.title, text: item.body }));
              return (
                <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                  {items.length ? <Points items={items} /> : null}
                </Section>
              );
            })}
            {content.faq?.length ? (
              <Faq items={content.faq.map((q) => ({ question: q.question, answer: q.answer }))} />
            ) : null}
            {closing ? (
              <Section id={closing.id} title={closing.title} lead={closing.body}>
                {(closing.items ?? closing.steps ?? []).length ? (
                  <Points items={(closing.items ?? closing.steps ?? []).map((item) => ({ title: item.title, text: item.body }))} />
                ) : null}
                <p>
                  {primary ? <a className="hpc-primary hpc-primary-link" href={primary.href}>{primary.label}</a> : null}
                  {secondary.map((cta) => (
                    <a key={cta.href} href={cta.href}>{cta.label}</a>
                  ))}
                </p>
              </Section>
            ) : null}
          </div>
        </div>
      </Container>
    </PageShell>
  );
}
