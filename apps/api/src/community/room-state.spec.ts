import { roomState } from './community.service.js';

const now = new Date('2026-12-14T20:00:00Z');
const at = (h: number) => new Date(now.getTime() + h * 3600_000);

describe('roomState', () => {
  it('film threads are always open', () => {
    expect(roomState({ kind: 'film_thread', opensAt: null, closesAt: null }, now)).toBe(
      'always_open',
    );
  });

  it('is scheduled before opens_at', () => {
    expect(roomState({ kind: 'club_room', opensAt: at(1), closesAt: at(3) }, now)).toBe(
      'scheduled',
    );
  });

  it('is open between opens_at and closes_at', () => {
    expect(roomState({ kind: 'club_room', opensAt: at(-1), closesAt: at(1) }, now)).toBe('open');
  });

  it('is closed from closes_at on', () => {
    expect(roomState({ kind: 'club_room', opensAt: at(-3), closesAt: at(0) }, now)).toBe('closed');
  });
});
