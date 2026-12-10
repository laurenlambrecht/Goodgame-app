import { Linking } from 'react-native';

// Public pages Apple asks for (privacy policy, terms, support), on the GoodGame website.
export const SITE = 'https://joingoodgame.com';
export const LINKS = {
  privacy: `${SITE}/privacy/`,
  terms: `${SITE}/terms/`,
  support: `${SITE}/support/`,
};

export const open = (url: string) => Linking.openURL(url).catch(() => {});
