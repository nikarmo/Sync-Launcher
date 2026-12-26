import { expect, it } from 'vitest';
import { forgetRouteOverview, takeRouteOverview } from './routeOverview';

it('shows the whole route once for each destination', () => {
  expect(takeRouteOverview('home')).toBe(true);
  expect(takeRouteOverview('home')).toBe(false);
  expect(takeRouteOverview('work')).toBe(true);
  forgetRouteOverview();
  expect(takeRouteOverview('work')).toBe(true);
});
