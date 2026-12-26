import { Profile } from '@core/models';
import { ContactChannel } from './contact-channel.model';

const WHATSAPP_BASE_URL = 'https://wa.me/';

/** Last part of a profile URL: `https://github.com/someone/` gives `someone`. */
function handleOf(url: string): string {
  const path = url.split(/[?#]/)[0].replace(/\/+$/, '');
  return path.slice(path.lastIndexOf('/') + 1);
}

/** The channels filled in on the profile, professional ones first. Email is shown on its own. */
export function buildContactChannels(profile: Profile | null): ContactChannel[] {
  if (!profile) return [];
  const {
    linkedin_url: linkedin,
    whatsapp,
    github_url: github,
    instagram_url: instagram,
  } = profile;
  return [
    ...(linkedin ? [{ name: 'LinkedIn', handle: handleOf(linkedin), url: linkedin }] : []),
    ...(whatsapp
      ? [
          {
            name: 'WhatsApp',
            handle: whatsapp,
            url: `${WHATSAPP_BASE_URL}${whatsapp.replace(/\D/g, '')}`,
          },
        ]
      : []),
    ...(github ? [{ name: 'GitHub', handle: handleOf(github), url: github }] : []),
    ...(instagram ? [{ name: 'Instagram', handle: handleOf(instagram), url: instagram }] : []),
  ];
}
