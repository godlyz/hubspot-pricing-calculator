"use client";

// The owner's analytics tags, mounted once in the rendered body. Renders
// nothing: in a useEffect on the production build only it reads
// siteConfig.analyticsTags and appends each vendor's script to document.head
// with the vendor's bootstrap written as ordinary code (never as script
// text). Preview builds and builds without tags load nothing at all. The ids
// below are the owner's public analytics identifiers from lib/site-config.json.
import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

type AnalyticsTags = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string } | null;
};

type DataLayerWindow = typeof window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ClarityFn;
};

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

export default function AnalyticsLoader() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (siteConfig as { analyticsTags?: AnalyticsTags | null }).analyticsTags;
    if (!tags) return;

    const mounted = new Set<string>();
    const add = (key: string, src: string, attrs?: Record<string, string>, bootstrap?: () => void) => {
      if (!src) return;
      // Idempotent: a tag already in the head (a second mount, a fast-path
      // render) must never load twice.
      if (mounted.has(key) || document.head.querySelector(`script[data-analytics="${key}"]`)) return;
      mounted.add(key);
      if (bootstrap) bootstrap();
      const el = document.createElement("script");
      el.src = src;
      el.async = true;
      el.setAttribute("data-analytics", key);
      for (const [name, value] of Object.entries(attrs ?? {})) el.setAttribute(name, value);
      document.head.appendChild(el);
    };

    const w = window as DataLayerWindow;

    // GA4
    if (tags.ga4) {
      add(`ga4:${tags.ga4}`, `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`, undefined, () => {
        w.dataLayer = w.dataLayer || [];
        w.gtag = function (...args: unknown[]) {
          w.dataLayer!.push(args);
        };
        w.gtag("js", new Date());
        w.gtag("config", tags.ga4);
      });
    }

    // Google Tag Manager
    if (tags.gtm) {
      add(`gtm:${tags.gtm}`, `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`, undefined, () => {
        w.dataLayer = w.dataLayer || [];
        w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      });
    }

    // Microsoft Clarity
    if (tags.clarity) {
      add(`clarity:${tags.clarity}`, `https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`, undefined, () => {
        w.clarity =
          w.clarity ||
          function (...args: unknown[]) {
            const fn = w.clarity as ClarityFn;
            fn.q = fn.q || [];
            fn.q.push(args);
          };
      });
    }

    // Cloudflare Web Analytics
    if (tags.cloudflare) {
      add("cloudflare-insights", "https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible (self-hosted or cloud; the URL is the owner's, never written here)
    const plausibleSrc = tags.plausible?.src;
    if (plausibleSrc) {
      let plausibleUrl = "";
      try {
        if (new URL(plausibleSrc).protocol === "https:") plausibleUrl = plausibleSrc;
      } catch {
        plausibleUrl = "";
      }
      if (plausibleUrl) {
        add(`plausible:${plausibleSrc}`, plausibleSrc, {
          ...(tags.plausible?.domain ? { "data-domain": tags.plausible.domain } : {}),
        });
      }
    }
  }, []);

  return null;
}
