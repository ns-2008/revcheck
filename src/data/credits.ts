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
    changes: 'Cropped, resized and converted to greyscale.',
  },
  {
    id: 'hero-dark-studio',
    title: 'A black sports car in a dark room',
    author: 'Tuna Ekici',
    licence: 'Unsplash Licence',
    licenceUrl: 'https://unsplash.com/license',
    sourceUrl: 'https://unsplash.com/photos/a-black-sports-car-in-a-dark-room-0xySZZ8OK1o',
    changes: 'Resized and converted to greyscale.',
  },
  {
    id: 'taillight-night',
    title: 'Black car with red lights',
    author: 'Joey Banks',
    licence: 'Unsplash Licence',
    licenceUrl: 'https://unsplash.com/license',
    sourceUrl: 'https://unsplash.com/photos/black-car-with-red-lights-XUH3OSkdj4Y',
    changes: 'Resized. Colours unaltered.',
  },
  {
    id: 'mechanic-workshop',
    title: 'Mechanic working on car engine',
    author: 'Sten Rademaker',
    licence: 'Unsplash Licence',
    licenceUrl: 'https://unsplash.com/license',
    sourceUrl: 'https://unsplash.com/photos/mechanic-working-on-car-engine-UZUzvJEvKnI',
    changes: 'Resized and converted to greyscale.',
  },
  {
    id: 'gauges-night',
    title: 'Car speedometer with glowing red needles',
    author: 'Luca Freddi',
    licence: 'Unsplash Licence',
    licenceUrl: 'https://unsplash.com/license',
    sourceUrl: 'https://unsplash.com/photos/car-speedometer-with-glowing-red-needles-F7jlJKZui8o',
    changes: 'Resized. Colours unaltered.',
  },
];
