import { PageShell, TextSections } from "@/components/native/InnerPage";
import type { PageContent, SiteConfig } from "@/lib/content";

export default function MethodologyPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const cta = (content.ctas ?? [])[0];
  return (
    <PageShell config={config} title={content.h1} intro={content.heroText}>
      <TextSections
        sections={content.sections}
        aside={
          <section className="hpc-aside-card">
            <h2>Work out your own total</h2>
            <p>The calculator this methodology describes, with every published price list and onboarding rule built in.</p>
            <a className="hpc-button" href={cta?.href ?? "/"}>{cta?.label ?? "Estimate my HubSpot cost"}</a>
          </section>
        }
      />
    </PageShell>
  );
}
