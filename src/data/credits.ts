/**
 * Third-party media used in the app, with the attribution their licences require.
 * Shown in Profile → About. Add an entry here for every new licensed asset.
 */
export interface MediaCredit {
  id: string;
  title: string;
  author: string;
  licence: string;
  licenceUrl: string;
  sourceUrl: string;
  changes: string;
}

export const MEDIA_CREDITS: MediaCredit[] = [
  {
    id: 'hero-gtc4lusso',
    title: 'Ferrari GTC4Lusso T – Exterior',
    author: 'Ferrari (uploaded by DigitalevolutionF)',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ferrari_GTC4lusso_T_-_Exterior.jpg',
    changes: 'Cropped and resized. Colours unaltered.',
  },
];
