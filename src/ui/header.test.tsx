import { render, screen } from "@testing-library/react";
import { Header } from "./Header";

test("the header links to a new lobby, the daily lobby and the report", () => {
  render(<Header />);
  expect(screen.getByRole("link", { name: "ScoutLab" })).toHaveAttribute("href", "/");
  expect(screen.getByRole("link", { name: "Daily" })).toHaveAttribute("href", "/daily");
  expect(screen.getByRole("link", { name: "Your report" })).toHaveAttribute("href", "/report");
});

test("the ScoutLab link loads the page afresh, so a drill never outlives its address", () => {
  render(<Header />);
  // Next's own link would swap the address and keep the old drill on screen.
  let handledInPage = true;
  window.addEventListener("click", (e) => {
    handledInPage = e.defaultPrevented;
    e.preventDefault();
  }, { once: true });
  screen.getByRole("link", { name: "ScoutLab" }).click();
  expect(handledInPage).toBe(false);
});
