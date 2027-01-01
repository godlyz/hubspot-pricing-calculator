import { Container, Section } from "@/components/Layout";
import { PageShell, TextSections } from "@/components/native/InnerPage";
import type { PageContent, SiteConfig } from "@/lib/content";

export default function AboutPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  return (
    <PageShell config={config} title={content.h1} intro={content.heroText}>
      <TextSections
        sections={content.sections}
        aside={
          <section className="hpc-aside-card">
            <h2>Work out your own total</h2>
            <p>The calculator this page describes, with every price list and onboarding rule built in.</p>
            <a className="hpc-button" href="/#cost-calculator">Open the HubSpot Pricing Calculator</a>
          </section>
        }
      />
      <Container>
        <Section id="contact" title="Talk to the person behind it">
          <p>Questions about a figure, or a price that moved? <a href="/contact/">Use the contact form</a>; it reaches the owner directly.</p>
        </Section>
      </Container>
    </PageShell>
  );
}
