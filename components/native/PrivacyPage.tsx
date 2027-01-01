import { PageShell, TextSections } from "@/components/native/InnerPage";
import type { PageContent, SiteConfig } from "@/lib/content";

type Props = { content: PageContent; config: SiteConfig };

export default function PrivacyPage({ content, config }: Props) {
  return (
    <PageShell config={config} title={content.h1} intro={content.heroText}>
      <TextSections sections={content.sections} />
    </PageShell>
  );
}
