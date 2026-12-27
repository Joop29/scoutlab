import { dayName, seedForDay, today, untilNextDay } from "./day";

test("a day is the player's own date", () => {
  expect(today(new Date(2026, 11, 28, 0, 0, 0))).toBe("2026-12-28");
  expect(today(new Date(2026, 11, 28, 23, 59, 59))).toBe("2026-12-28");
  expect(today(new Date(2027, 0, 5, 12))).toBe("2027-01-05");
});

test("the date is the seed", () => {
  expect(seedForDay("2026-12-28")).toBe(20261228);
  expect(seedForDay("2027-01-05")).toBe(20270105);
});

test("days are named in words", () => {
  expect(dayName("2026-12-28")).toBe("28 December");
  expect(dayName("2027-01-05")).toBe("5 January");
});

test.each([
  [new Date(2026, 11, 28, 17, 48), "6 h 12 min"],
  [new Date(2026, 11, 28, 22, 0), "2 h 0 min"],
  [new Date(2026, 11, 28, 23, 15), "45 min"],
  [new Date(2026, 11, 28, 23, 59, 30), "less than a minute"],
  [new Date(2026, 11, 29, 0, 0), null],
  [new Date(2026, 11, 30, 9), null],
])("at %s the next lobby is in: %s", (now, expected) => {
  expect(untilNextDay("2026-12-28", now)).toBe(expected);
});

test("the last day of a year leads into the next", () => {
  expect(untilNextDay("2026-12-31", new Date(2026, 11, 31, 23, 0))).toBe("1 h 0 min");
});
