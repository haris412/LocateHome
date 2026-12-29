export const environment = {
  production: false,
  siteUrl: 'https://soletechs.net/property.web',
  //apiUrl: 'http://localhost:3000',
  apiUrl: 'https://soletechs.net/property.api',
  /** Region for `s3://…` URLs (matches bucket, e.g. locatehome.s3.eu-north-1.amazonaws.com). */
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
    username: 'harissaeed',
    userAgent: 'LocateHome/1.0'
  },
  overpass: {
    interpreterUrl: 'https://overpass-api.de/api/interpreter'
  }
};
