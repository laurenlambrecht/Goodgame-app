import { Linking } from 'react-native';

// Public pages Apple asks for (privacy policy, terms, support). Change SITE when the website moves to its own domain.
export const SITE = 'https://laurenlambrecht.github.io/GoodGames-web';
export const LINKS = {
  privacy: `${SITE}/privacy/`,
  terms: `${SITE}/terms/`,
  support: `${SITE}/support/`,
};

export const open = (url: string) => Linking.openURL(url).catch(() => {});
