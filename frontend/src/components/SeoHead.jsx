import { useEffect } from 'react';
import { DEFAULT_SEO_KEYWORDS_STRING } from '../data/seoKeywords';

export const SITE_NAME = 'La Villa Comunale di Lecce';
export const SITE_URL = 'https://www.villacomunalelecce.it';
export const DEFAULT_KEYWORDS = DEFAULT_SEO_KEYWORDS_STRING;

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href) {
  if (!href) return;
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function toAbsoluteUrl(pathOrUrl) {
  if (!pathOrUrl) return `${SITE_URL}/`;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const prefix = pathOrUrl.startsWith('/') ? '' : '/';
  return `${SITE_URL}${prefix}${pathOrUrl}`;
}

export default function SeoHead({
  title,
  description,
  keywords = DEFAULT_KEYWORDS,
  canonicalPath,
  image = '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg',
  imageAlt = 'Eventi della Villa Comunale di Lecce – Giardini Pubblici Giuseppe Garibaldi',
  type = 'website',
  noindex = false,
  jsonLd = null,
  breadcrumbs = null,
}) {
  useEffect(() => {
    const hasSiteName =
      title && /villa comunale/i.test(title) && /lecce/i.test(title);
    const fullTitle = title
      ? hasSiteName
        ? title
        : `${title} | ${SITE_NAME}`
      : `${SITE_NAME} – Eventi della Villa Comunale Lecce, Natale in Villa, Pony, Rapaci e Serate Musicali`;

    const desc =
      description ||
      'Scopri tutti gli eventi della Villa Comunale di Lecce (Giardini pubblici Giuseppe Garibaldi): Natale in Villa, passeggiate con pony, volo con rapaci, serate musicali, jam session, mercatini di Natale, laboratori creativi, yoga e notizie.';

    const canonicalUrl = canonicalPath
      ? toAbsoluteUrl(canonicalPath)
      : toAbsoluteUrl(`${window.location.pathname}${window.location.search}`);

    const imageUrl = toAbsoluteUrl(image);

    document.title = fullTitle;
    upsertMeta('name', 'description', desc);
    upsertMeta('name', 'keywords', keywords);
    upsertMeta(
      'name',
      'robots',
      noindex
        ? 'noindex, follow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
    upsertLink('canonical', canonicalUrl);

    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:locale', 'it_IT');
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', desc);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', imageUrl);
    upsertMeta('property', 'og:image:alt', imageAlt || fullTitle);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', desc);
    upsertMeta('name', 'twitter:image', imageUrl);
    upsertMeta('name', 'twitter:image:alt', imageAlt || fullTitle);

    const graphItems = [];
    if (jsonLd) {
      if (Array.isArray(jsonLd)) {
        graphItems.push(...jsonLd);
      } else {
        graphItems.push(jsonLd);
      }
    }
    if (Array.isArray(breadcrumbs) && breadcrumbs.length > 0) {
      graphItems.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs.map((b, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: b.name,
          item: toAbsoluteUrl(b.path),
        })),
      });
    }

    let ldScript = document.getElementById('dynamic-seo-jsonld');
    if (graphItems.length > 0) {
      if (!ldScript) {
        ldScript = document.createElement('script');
        ldScript.id = 'dynamic-seo-jsonld';
        ldScript.type = 'application/ld+json';
        document.head.appendChild(ldScript);
      }
      const payload =
        graphItems.length === 1
          ? graphItems[0]
          : {
              '@context': 'https://schema.org',
              '@graph': graphItems.map((item) => {
                const { '@context': _ctx, ...rest } = item;
                return rest;
              }),
            };
      ldScript.textContent = JSON.stringify(payload);
    } else if (ldScript) {
      ldScript.remove();
    }
  }, [
    title,
    description,
    keywords,
    canonicalPath,
    image,
    imageAlt,
    type,
    noindex,
    jsonLd,
    breadcrumbs,
  ]);

  return null;
}
