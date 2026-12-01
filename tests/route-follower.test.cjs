const test = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('./helpers/load-typescript.cjs');
const { RouteFollower } = loader()('app/apps/navigate/route-follower.ts');

// Two long legs and a right-angle turn: a short map window can lie entirely
// between vertices, even when the route is nowhere near its first leg.
const route = { coordinates: [[0, 0], [0.01, 0], [0.01, 0.01]], steps: [
  { distanceMeters: 1112, durationSec: 300 }, { distanceMeters: 1112, durationSec: 300 },
  { distanceMeters: 0, durationSec: 0 },
] };

test('the follow map draws the current leg when no vertex lies inside its window', () => {
  const follower = new RouteFollower(route);
  const { alongMeters } = follower.update(0.01, 0.005);
  const slice = follower.routeSliceAround(alongMeters, 0, 120);
  assert.equal(slice[0][0], 0.01);
  assert.equal(slice.at(-1)[0], 0.01);
  assert.ok(slice[0][1] <= 0.005 && slice.at(-1)[1] > 0.005, 'path must span the fix and point north');
});

test('a fix back on the route resets the streak required for rerouting', () => {
  const follower = new RouteFollower(route);
  const offRoute = () => follower.update(0.005, -0.002).offRoute;
  assert.equal(offRoute(), false);
  assert.equal(offRoute(), false);
  assert.equal(follower.update(0.005, 0).offRoute, false);
  assert.equal(offRoute(), false);
  assert.equal(offRoute(), false);
  assert.equal(offRoute(), true);
});
