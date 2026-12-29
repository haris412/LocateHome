export const environment = {
  production: true,
  siteUrl: 'https://soletechs.net/property.web',
  apiUrl: 'https://soletechs.net/property.api', // local SSR test — change to real URL before deploying
  /** Region for `s3://…` URLs (match your S3 bucket region). */
  awsS3Region: 'eu-north-1',
  listingCountryCode: 'PK',
  map: {
    tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    tileAttribution: '&copy; OpenStreetMap contributors',
    initialCenter: [30.3753, 69.3451] as [number, number],
    initialZoom: 5,
    minZoom: 3,
    maxZoom: 19
  },
  geonames: {
    searchUrl: 'http://api.geonames.org/searchJSON',
    username: 'demo',
    userAgent: 'LocateHome/1.0'
  },
  overpass: {
    interpreterUrl: 'https://overpass-api.de/api/interpreter'
  }
};
