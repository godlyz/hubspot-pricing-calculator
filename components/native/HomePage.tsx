import { Container, Faq, Points, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import CostCalculator, { breakdownLines } from "@/components/native/CostCalculator";
import type { PageContent, PageSection, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { SAMPLES } from "@/lib/hubspot-pricing";

function PriceTable({ section }: { section: PageSection }) {
  const table = section.table;
  if (!table) return null;
  return (
    <figure className="hpc-table">
      <div className="ss-scroll">
        <table>
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead><tr>{table.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.recordKey ?? row.cells[0]}>
                {row.cells.map((cell, i) => (i === 0 ? <th key={i} scope="row">{renderCopy(cell)}</th> : <td key={i}>{renderCopy(cell)}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.lastCheckedAt ? <figcaption>Checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time> against HubSpot's published prices.</figcaption> : null}
    </figure>
  );
}

function HomeSection({ section }: { section: PageSection }) {
  const items = (section.items ?? section.steps ?? []).map((item) => ({ title: item.title, text: item.body }));
  return (
    <Section id={section.id} title={section.title}>
      {section.body ? <p>{renderCopy(section.body)}</p> : null}
      {section.table ? <PriceTable section={section} /> : null}
      {items.length ? <Points items={items} /> : null}
    </Section>
  );
}

export default function HomePage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const ui = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const faqSection = sections.find((s) => s.id === "faq");
  const closing = sections.find((s) => s.id === "closing");
  const rest = sections.filter((s) => s.id !== "faq" && s.id !== "closing");
  return (
    <>
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={config} />
      <main id="main">
        <section className="hpc-hero" aria-labelledby="cost-title">
          <Container>
            <h1 className="hpc-title" id="cost-title">{content.h1}</h1>
            <CostCalculator t={ui} language={config.language} samples={SAMPLES} renderLine={breakdownLines} />
            {content.heroText ? <p className="hpc-lede">{renderCopy(content.heroText)}</p> : null}
          </Container>
        </section>
        <div className="hpc-below">
          <Container>
            {rest.map((section) => <HomeSection key={section.id} section={section} />)}
            {faqSection ? <Faq items={(content.faq ?? []).map((q) => ({ question: q.question, answer: q.answer }))} /> : null}
            {closing ? (
              <Section id="closing" title={closing.title}>
                {closing.body ? <p>{closing.body}</p> : null}
                <p><a className="hpc-primary hpc-primary-link" href="#cost-calculator">{ui.calculate}</a></p>
              </Section>
            ) : null}
          </Container>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}


function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
