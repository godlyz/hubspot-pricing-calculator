import type { ReactNode } from "react";
import { Container, Points, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import type { PageContent, SiteConfig } from "@/lib/content";

/**
 * An inner page's shell: skip link, header, its title band, then the body the page passes in
 * (its sections, each composed by the page itself), the footer. Pages share only this shell.
 */
export function PageShell({ config, title, intro, wide = false, children }: {
  config: SiteConfig; title: string; intro?: ReactNode; wide?: boolean; children: ReactNode;
}) {
  return (
    <>
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={config} />
      <main id="main">
        <header className="hpc-page-head">
          <Container className={wide ? "hpc-wide" : undefined}>
            <h1>{title}</h1>
            {intro ? <p className="hpc-page-intro">{intro}</p> : null}
          </Container>
        </header>
        {children}
      </main>
      <SiteFooter config={config} />
    </>
  );
}

/** A content page's sections in their array order, as titled text blocks with their lists. */
export function TextSections({ sections, aside }: { sections: PageContent["sections"]; aside?: ReactNode }) {
  return (
    <Container className="hpc-wide">
      <div className="hpc-cols">
        {aside ? <aside className="hpc-aside">{aside}</aside> : null}
        <div className="hpc-prose">
          {sections.map((section) => {
            const items = (section.items ?? section.steps ?? []).map((item) => ({ title: item.title, text: item.body }));
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                {items.length ? <Points items={items} /> : null}
              </Section>
            );
          })}
        </div>
      </div>
    </Container>
  );
}

export type { PageContent };
