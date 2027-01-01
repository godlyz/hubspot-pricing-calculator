"use client";

import { useState } from "react";
import { Container, PrimaryAction, Points, Section } from "@/components/Layout";
import { PageShell } from "@/components/native/InnerPage";
import type { PageContent, SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";

export default function ContactPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor(config.language);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const body = JSON.stringify({ name: String(data.get("name") ?? ""), email: String(data.get("email") ?? ""), message: String(data.get("message") ?? ""), path: "/contact/" });
    setBusy(true);
    setStatus(t.contactSending);
    try {
      const response = await fetch("/api/_site/contact", { method: "POST", headers: { "content-type": "application/json" }, body });
      if (!response.ok) throw new Error(String(response.status));
      setStatus(t.contactSent);
      form.reset();
    } catch {
      setStatus(t.contactFailed);
    } finally {
      setBusy(false);
    }
  }
  return (
    <PageShell config={config} title={content.h1} intro={content.heroText}>
      <Container className="hpc-wide">
        <div className="hpc-cols">
          <div className="hpc-prose">
            {content.sections.map((section) => (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                {section.items?.length ? (
                  <Points
                    items={section.items.map((item) => ({ title: item.title, text: item.body }))}
                  />
                ) : null}
              </Section>
            ))}
          </div>
          <form className="hpc-form" data-shipsite-contact onSubmit={submit} aria-busy={busy || undefined}>
            <div className="ss-field">
              <label htmlFor="c-name">{t.contactName}</label>
              <input id="c-name" name="name" type="text" autoComplete="name" required />
            </div>
            <div className="ss-field">
              <label htmlFor="c-email">{t.contactEmail}</label>
              <input id="c-email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="ss-field">
              <label htmlFor="c-message">{t.contactMessage}</label>
              <textarea id="c-message" name="message" rows={6} required />
            </div>
            <PrimaryAction type="submit" aria-disabled={busy || undefined}>{busy ? t.contactSending : t.contactSend}</PrimaryAction>
            <p data-shipsite-status role="status" aria-live="polite">{status}</p>
          </form>
        </div>
      </Container>
    </PageShell>
  );
}
