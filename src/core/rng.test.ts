import { createRng } from "./rng";

test("the same seed gives the same sequence", () => {
  const a = createRng(7);
  const b = createRng(7);
  const draw = (r: typeof a) => Array.from({ length: 50 }, () => r.next());
  expect(draw(a)).toEqual(draw(b));
});

test("different seeds give different sequences", () => {
  expect(createRng(1).next()).not.toBe(createRng(2).next());
});

test("int covers both ends and nothing else", () => {
  const r = createRng(1);
  const seen = new Set(Array.from({ length: 500 }, () => r.int(1, 3)));
  expect(seen).toEqual(new Set([1, 2, 3]));
});
