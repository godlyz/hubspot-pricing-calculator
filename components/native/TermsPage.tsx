import { PageShell, TextSections } from "@/components/native/InnerPage";
import type { PageContent, SiteConfig } from "@/lib/content";

export default function TermsPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  return (
    <PageShell config={config} title={content.h1} intro={content.heroText}>
      <TextSections sections={content.sections} />
    </PageShell>
  );
}
