// What search engines read about the site (schema.org data in the <head>). Only facts that are
// already on the pages.
const SITE = 'https://simonkuester.com';

export const person = {
  '@type': 'Person',
  '@id': `${SITE}/#simon`,
  name: 'Simon Kuester',
  url: `${SITE}/`,
  jobTitle: 'Cybersecurity Engineer',
  worksFor: { '@type': 'Organization', name: 'Genix Cyber' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'University of North Georgia' },
  knowsAbout: ['Identity and access management', 'Privileged access management', 'Non-human identities', 'Detection engineering'],
  sameAs: ['https://www.linkedin.com/in/simonkuester/'],
};

export const aboutSite = () => ({
  '@context': 'https://schema.org',
  '@graph': [person, { '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: 'Simon Kuester', publisher: { '@id': person['@id'] } }],
});

export const aboutPost = (post: { title: string; summary: string; date: Date; image: string; path: string }) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: post.title,
  description: post.summary,
  datePublished: post.date.toISOString().slice(0, 10),
  image: new URL(post.image, SITE).href,
  mainEntityOfPage: new URL(post.path, SITE).href,
  author: { '@type': 'Person', '@id': person['@id'], name: person.name, url: person.url },
});

/** JSON for a <script> block: a "<" in the text could otherwise end the block early. */
export const asJson = (data: object) => JSON.stringify(data).replaceAll('<', '\\u003c');
