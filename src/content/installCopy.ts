import { pushEnabled } from '../utils/featureFlags';

/** Everything the «Lagre siden som app» card and its guide say, in one language. */
export type InstallCopy = {
  title: string;
  blurb: string;
  /** Opens the guide. */
  button: string;
  guideTitle: string;
  installNow: string;
  close: string;
  androidTitle: string;
  androidSteps: string[];
  iosTitle: string;
  iosSteps: string[];
  iosNote: string;
};

const GUIDE = {
  guideTitle: 'Lagre siden som app',
  installNow: 'Installer nå',
  close: 'Lukk',
  androidTitle: 'Android (Chrome)',
  androidSteps: [
    'Åpne siden i Chrome.',
    'Trykk på menyen med tre prikker øverst til høyre.',
    'Velg «Installer app» eller «Legg til på startskjermen».',
    'Trykk «Installer» for å bekrefte.',
  ],
  iosTitle: 'iPhone (Safari)',
  iosSteps: [
    'Åpne siden i Safari. Åpner du den fra Facebook eller en annen app, trykk først «Åpne i Safari».',
    'Trykk på Del-knappen, firkanten med pil opp, nederst på skjermen.',
    'Velg «Legg til på Hjem-skjerm».',
    'Trykk «Legg til».',
    'Åpne SBSK fra Hjem-skjermen.',
  ],
  iosNote:
    'På iPhone virker varsler bare når du åpner appen fra Hjem-skjermen. Du trenger iOS 16.4 eller nyere.',
} as const;

// The board portal and the public site are Norwegian only; the member page has its own
// translated copy in `i18n/locales/*/member.json`.
export const BOARD_INSTALL_COPY: InstallCopy = {
  ...GUIDE,
  androidSteps: [...GUIDE.androidSteps],
  iosSteps: [...GUIDE.iosSteps],
  title: 'Lagre styreportalen som app',
  blurb: pushEnabled
    ? 'Få varsler om nye meldinger og påmeldinger, og ha innsjekk, arrangementer og medlemskort rett på Hjem-skjermen.'
    : 'Ha meldinger, innsjekk, arrangementer og medlemskort rett på Hjem-skjermen.',
  button: 'Slik gjør du det',
};

export const PUBLIC_INSTALL_COPY: InstallCopy = {
  ...BOARD_INSTALL_COPY,
  title: 'Lagre siden som app',
  blurb: 'Lagre siden på telefonen, så åpner den som en app.',
  button: 'Lagre siden som app',
};
