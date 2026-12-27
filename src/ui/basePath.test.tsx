import { render, screen } from "@testing-library/react";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

test("full page links stay inside a site hosted under a folder", async () => {
  vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "/scoutlab");
  vi.resetModules();
  const { Header } = await import("./Header");
  const { PRACTICE_LINK } = await import("./practice");
  render(<Header />);
  expect(screen.getByRole("link", { name: "ScoutLab" })).toHaveAttribute("href", "/scoutlab/");
  expect(PRACTICE_LINK).toBe("/scoutlab/?practice=1");
});
