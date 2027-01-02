import type { ReactNode } from "react";

import { Container } from "@/components/Layout";
import { PageShell } from "@/components/native/InnerPage";
import type { PageContent, PageTable, SiteConfig } from "@/lib/content";

// The frozen copy carries its citations as markdown-style links. Render them
// in place so a reader can follow each source where it is claimed; the
// platform document wrapper re-emits the same hrefs as visible references.
const MARKDOWN_LINK = /\[([^\]]+)\]\(([^()\s]+)\)/g;

function richText(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(MARKDOWN_LINK)) {
    const start = match.index ?? 0;
    if (start > cursor) nodes.push(text.slice(cursor, start));
    const [, label, href] = match;
    const external = /^https?:\/\//i.test(href);
    nodes.push(
      external
        ? <a key={start} href={href} target="_blank" rel="noopener noreferrer">{label}</a>
        : <a key={start} href={href}>{label}</a>,
    );
    cursor = start + match[0].length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

function PriceTable({ table }: { table: PageTable }) {
  return (
    <figure className="hpc-table">
      <table>
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            {table.columns.map((column) => (
              <th key={column} scope="col">{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.cells.map((cell, cellIndex) =>
                cellIndex === 0
                  ? <th key={cellIndex} scope="row">{cell}</th>
                  : <td key={cellIndex}>{cell}</td>,
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );}

export default function PricingChangesPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const cta = (content.ctas ?? [])[0];
  return (
    <PageShell config={config} title={content.h1} intro={content.heroText}>
      <Container className="hpc-wide">
        <div className="hpc-cols">
          <aside className="hpc-aside">
            <section className="hpc-aside-card">
              <h2>Price your own seats</h2>
              <p>Every figure on this page is a published list price with a check date. Your own bill is seats × list price plus onboarding — the calculator works it out and copies the total.</p>
              <a className="hpc-button" href={cta?.href ?? "/"}>{cta?.label ?? "Price my HubSpot seats"}</a>
            </section>
          </aside>
          <div className="hpc-prose">
            {content.sections.map((section) => (
              <section key={section.id} id={section.id}>
                <h2>{section.title}</h2>
                <p>{richText(section.body)}</p>
                {section.table ? <PriceTable table={section.table} /> : null}
              </section>
            ))}
            {content.faq?.length ? (
              <section id="questions">
                <h2>Frequently asked questions</h2>
                {content.faq.map((item) => (
                  <details key={item.question}>
                    <summary>{item.question}</summary>
                    <p>{richText(item.answer)}</p>
                  </details>
                ))}
              </section>
            ) : null}
          </div>
        </div>
      </Container>
    </PageShell>
  );
}
