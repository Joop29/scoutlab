import { screen } from "@testing-library/react";
import { click, fillQuiz, openQuiz, setCopies } from "./testUtils";

const submit = () => screen.getByRole("button", { name: "Check answers" });
const box = (name: string) => screen.getByRole("checkbox", { name });

test("Nobody and players rule each other out", () => {
  openQuiz(1);
  click("Player 2", "checkbox");
  click("Nobody", "checkbox");
  expect(box("Nobody")).toBeChecked();
  expect(box("Player 2")).not.toBeChecked();
  click("Player 4", "checkbox");
  expect(box("Nobody")).not.toBeChecked();
  expect(box("Player 4")).toBeChecked();
});

test("you can't submit until all four are answered", () => {
  openQuiz(1);
  expect(submit()).toBeDisabled();
  click("Nobody", "checkbox");
  setCopies("4");
  click("Left", "radio");
  expect(submit()).toBeDisabled();
  click(/^Roll/, "radio");
  expect(submit()).toBeEnabled();
  click("Nobody", "checkbox"); // unticked, so question 1 is blank again
  expect(submit()).toBeDisabled();
});

test.each(["", "-1", "2.5", "11", "1e1"])("a copy count of '%s' can't be submitted", (value) => {
  const { key } = openQuiz(1);
  fillQuiz(key);
  setCopies(value);
  expect(submit()).toBeDisabled();
});

test.each(["0", "10"])("a copy count of %s can be submitted", (value) => {
  const { key } = openQuiz(1);
  fillQuiz(key);
  setCopies(value);
  expect(submit()).toBeEnabled();
});

test("the carry question says whose carry and from which view", () => {
  const { lobby } = openQuiz(1);
  const question = screen.getByRole("group", { name: /carry/ });
  expect(question).toHaveTextContent(lobby.opponents[lobby.nextOpponent].name);
  expect(question).toHaveTextContent("as you saw it while scouting");
});

test("gold is still visible for the roll question", () => {
  const { lobby } = openQuiz(1);
  expect(screen.getByRole("list", { name: "Your situation" })).toHaveTextContent(`${lobby.gold} gold`);
});
