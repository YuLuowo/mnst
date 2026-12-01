import { SITE_URL } from "@/lib/api";

export function buildOgImageUrl(params: { title: string; subtitle: string; tag: string }): string {
  const sp = new URLSearchParams({
    title: params.title,
    subtitle: params.subtitle,
    tag: params.tag,
  });
  return `${SITE_URL}/api/og?${sp.toString()}`;
}

export function buildPageOg(params: {
  path: string;
  title: string;
  subtitle: string;
  tag: string;
}) {
  const imageUrl = buildOgImageUrl(params);
  return {
    openGraph: {
      title: `${params.title} | MNST 怪物彈珠圖鑑`,
      description: params.subtitle,
      url: `${SITE_URL}${params.path}`,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: params.title }],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: `${params.title} | MNST 怪物彈珠圖鑑`,
      description: params.subtitle,
      images: [imageUrl],
    },
  };
}

export function buildSoftwareAppJsonLd(params: {
  name: string;
  description: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: params.name,
    description: params.description,
    url: `${SITE_URL}${params.path}`,
    applicationCategory: "GameApplication",
    operatingSystem: "Web",
    inLanguage: "zh-TW",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "TWD",
    },
  };
}
