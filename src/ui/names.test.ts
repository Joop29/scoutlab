import { percent } from "./names";

test.each([
  [0.352, "35%"],
  [0.498, "49.8%"], // reproduced from seed 74897768 with a guess of 6
  [0.49999, "49.9%"],
  [0.5, "50%"],
  [0.504, "50%"],
])("percent(%f) is %s, and never rounds across the 50%% line", (chance, want) => {
  expect(percent(chance)).toBe(want);
});
