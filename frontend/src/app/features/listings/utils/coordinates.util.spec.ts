import { coordinateKey, validPropertyCoordinates } from './coordinates.util';

describe('coordinates utilities', () => {
  it('accepts finite in-range numeric coordinates', () => {
    expect(validPropertyCoordinates(31.5204, 74.3587)).toEqual({ latitude: 31.5204, longitude: 74.3587 });
  });

  it('rejects missing, non-numeric, out-of-range and suspicious default values', () => {
    expect(validPropertyCoordinates(null, 74)).toBeNull();
    expect(validPropertyCoordinates('31.5', 74)).toBeNull();
    expect(validPropertyCoordinates(91, 74)).toBeNull();
    expect(validPropertyCoordinates(31, 181)).toBeNull();
    expect(validPropertyCoordinates(0, 0)).toBeNull();
  });

  it('groups effectively identical points to six decimal places', () => {
    expect(coordinateKey({ latitude: 31.5204001, longitude: 74.3587001 })).toBe('31.52040,74.35870');
  });
});
