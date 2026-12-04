import { faq, packages, site } from '../data/site';
import { absoluteUrl } from './url';

/**
 * Structured data (schema.org) for the homepage.
 * Packages and prices come from src/data/site.ts so the page and the search engine data never drift apart.
 */
export function homeSchema() {
  // Without a trailing slash so that `${base}/#business` is correct.
  const base = absoluteUrl().replace(/\/$/, '');
  const { address } = site;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfessionalService',
        '@id': `${base}/#business`,
        name: site.name,
        legalName: site.legalName,
        slogan: site.claim,
        description: site.shortDescription,
        url: `${base}/`,
        telephone: site.phoneE164,
        logo: `${base}/assets/img/icon-512.png`,
        image: absoluteUrl(site.ogImage),
        priceRange: '€€',
        currenciesAccepted: 'EUR',
        address: {
          '@type': 'PostalAddress',
          streetAddress: address.street,
          postalCode: address.postalCode,
          addressLocality: address.locality,
          addressRegion: address.region,
          addressCountry: address.country,
        },
        areaServed: site.areaServed.map((name) => ({
          '@type': name === 'Südpfalz' ? 'AdministrativeArea' : 'City',
          name,
        })),
        founder: { '@id': `${base}/#founder` },
        knowsAbout: ['Webdesign', 'Shopify', 'Barrierefreiheit (WCAG)', 'Prozessautomatisierung', 'Künstliche Intelligenz'],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Pakete',
          itemListElement: packages.map((p) => ({
            '@type': 'Offer',
            name: p.name,
            description: p.contents,
            priceSpecification: {
              '@type': 'PriceSpecification',
              ...(p.from ? { minPrice: p.price } : { price: p.price }),
              priceCurrency: 'EUR',
              valueAddedTaxIncluded: true, // Kleinunternehmer: no VAT, the price is the final price
            },
          })),
        },
      },
      {
        '@type': 'Person',
        '@id': `${base}/#founder`,
        name: site.founder.name,
        jobTitle: site.founder.jobTitle,
        worksFor: { '@id': `${base}/#business` },
        hasCredential: site.founder.credentials.map((name) => ({
          '@type': 'EducationalOccupationalCredential',
          name,
        })),
      },
      {
        '@type': 'FAQPage',
        '@id': `${base}/#faq`,
        mainEntity: faq.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      },
      {
        '@type': 'WebSite',
        '@id': `${base}/#website`,
        url: `${base}/`,
        name: site.name,
        inLanguage: 'de-DE',
        publisher: { '@id': `${base}/#business` },
      },
    ],
  };
}
