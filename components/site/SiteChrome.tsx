"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Brand, Footer, Header } from "@/components/Layout";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

type Link = { label: string; href: string };

/** The site's header: brand left, its links grouped beside it, one row; the kit folds them into a drawer on a phone. */
export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const t = uiStringsFor(config.language);
  const pathname = usePathname();
  const path = currentPath ?? (pathname ? (pathname !== "/" && pathname.endsWith("/") ? pathname : `${pathname}/`) : "/");
  const inner: Link[] = (config.footerGroups ?? [])
    .flatMap((g) => g.links)
    .filter((l) => l.href !== "/" && !config.nav.some((n) => n.href === l.href));
  const isCurrent = (href: string) => (path === href ? "page" : undefined);
  const mark = <Brand name={config.brandName} logo={config.brandLogo ? <img src={config.brandLogo} alt="" width="28" height="28" /> : undefined} />;
  return (
    <Header
      className="hpc-header"
      brand={mark}
      links={<>
        {config.nav.map((link: Link) => <a key={link.href} href={link.href} aria-current={isCurrent(link.href)}>{link.label}</a>)}
        {inner.map((link) => <a key={link.href} href={link.href} aria-current={isCurrent(link.href)}>{link.label}</a>)}
      </>}
      menuLabel={t.menuLabel}
    />
  );
}

/** The site's footer: the brand, its link groups and the footer note. */
export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <Footer className="hpc-footer" smallprint={config.footerNote}>
      <div className="hpc-footer-grid">
        <div className="hpc-footer-brand">
          <Brand name={config.brandName} logo={config.brandLogo ? <img src={config.brandLogo} alt="" width="28" height="28" /> : undefined} />
        </div>
        {(config.footerGroups ?? []).map((group) => (
          <nav key={group.title} className="hpc-footer-group" aria-label={group.title}>
            <p className="hpc-footer-title">{group.title}</p>
            <ul>
              {group.links.map((link: Link) => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}
            </ul>
          </nav>
        ))}
      </div>
    </Footer>
  );
}

export type { ReactNode };
