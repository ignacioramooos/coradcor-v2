import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const BASE = "https://coradcor.org";

interface PageMeta {
  title: string;
  description: string;
}

const DEFAULT_META: PageMeta = {
  title: "Cor ad Cor — Anonymous peer support and journaling",
  description:
    "A calm, anonymous space to journal, reflect and talk heart to heart with a trained peer listener. Free, human-first, not therapy.",
};

const PAGES: Record<string, PageMeta> = {
  "/": DEFAULT_META,
  "/about": {
    title: "About Cor ad Cor — Heart to heart support",
    description:
      "Who is behind Cor ad Cor, why it exists and how anonymous peer listeners and private journaling work together.",
  },
  "/why": {
    title: "Why Cor ad Cor — Human support, not bots",
    description:
      "Why we built a human-first space for emotional wellness: anonymous peer listening, quiet reflection and no gamification.",
  },
  "/recursos": {
    title: "Help resources and crisis lines | Cor ad Cor",
    description:
      "Crisis help lines in Uruguay, including Línea Vida, plus breathing, journaling tools and publications like our 2026 report.",
  },
  "/informe-2026": {
    title: "Suicide prevention in Uruguay: 2026 report | Cor ad Cor",
    description:
      "Key 2025 figures on suicide in Uruguay, risk and protective factors, warning signs and where to find help today.",
  },
  "/philosophy": {
    title: "Philosophy: Marcus Aurelius quotes and essays | Cor ad Cor",
    description:
      "Daily quotes from Marcus Aurelius' Meditations and a community space to share essays and reflections.",
  },
  "/thanks": {
    title: "Thank you wall | Cor ad Cor",
    description:
      "The people who helped Cor ad Cor grow by inviting friends to a calm, anonymous space for emotional support.",
  },
  "/privacy": {
    title: "Privacy policy | Cor ad Cor",
    description: "How Cor ad Cor protects your anonymity and handles your data, journal entries and conversations.",
  },
  "/terms": {
    title: "Terms of use | Cor ad Cor",
    description: "The terms for using Cor ad Cor, a peer-support and reflection space that is not therapy or emergency care.",
  },
  "/login": {
    title: "Sign in | Cor ad Cor",
    description: "Sign in to your private Cor ad Cor room to journal, reflect or talk with a peer listener.",
  },
  "/signup/seeker": {
    title: "Create a free account | Cor ad Cor",
    description: "Join Cor ad Cor anonymously to journal privately and talk heart to heart with a trained peer listener.",
  },
  "/signup/listener": {
    title: "Become a peer listener | Cor ad Cor",
    description: "Volunteer as a Cor ad Cor listener: complete our formation program and offer anonymous 1-on-1 support.",
  },
};

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/** Sets a unique title, description, canonical and social tags for each public page. */
export function RouteMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
    const meta = PAGES[path];
    const url = `${BASE}${path === "/" ? "/" : path}`;
    const { title, description } = meta ?? DEFAULT_META;

    document.title = title;
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", url);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = url;
    setMeta("name", "robots", meta ? "index, follow" : "noindex");
  }, [pathname]);

  return null;
}
