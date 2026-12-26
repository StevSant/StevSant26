import { JsonLdSchema } from './seo.types';

/** Build a ProfilePage JSON-LD schema whose main entity is the given Person. */
export function buildProfilePageSchema(options: {
  url: string;
  name: string;
  inLanguage: string;
  person: JsonLdSchema;
}): JsonLdSchema {
  const { '@context': context, ...person } = options.person;
  return {
    '@context': context,
    '@type': 'ProfilePage',
    url: options.url,
    name: options.name,
    inLanguage: options.inLanguage,
    mainEntity: person,
  };
}
