import { decodeCursor, encodeCursor } from './cursor.js';

describe('cursor', () => {
  it('round-trips a date and an id', () => {
    const date = new Date('2026-12-14T10:00:00.000Z');
    expect(decodeCursor(encodeCursor(date, 'abc'))).toEqual({ createdAt: date, id: 'abc' });
  });

  it('returns null for garbage', () => {
    expect(decodeCursor('not-a-cursor')).toBeNull();
    expect(decodeCursor(undefined)).toBeNull();
  });
});
