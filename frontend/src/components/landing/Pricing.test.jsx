import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Pricing from "./Pricing";

function renderPricing() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<Pricing />} />
        <Route path="/register" element={<p>Registration page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Pricing", () => {
  it("takes Starter users to registration", () => {
    renderPricing();

    fireEvent.click(screen.getByRole("button", { name: "Start Free" }));

    expect(screen.getByText("Registration page")).toBeInTheDocument();
  });

  it("keeps Pro and Campus unavailable while showing the planned Pro price", () => {
    renderPricing();

    expect(screen.getByText("₹299")).toBeInTheDocument();
    expect(screen.getByText("/month")).toBeInTheDocument();
    expect(screen.getByText("Planned price")).toBeInTheDocument();
    expect(screen.getByText("Custom")).toBeInTheDocument();
    expect(screen.queryByText("Most Popular")).not.toBeInTheDocument();
    expect(screen.getByText("Coming Soon", { selector: "span" })).toBeInTheDocument();

    const comingSoonButtons = screen.getAllByRole("button", { name: "Coming Soon" });
    expect(comingSoonButtons).toHaveLength(2);
    expect(comingSoonButtons.every((button) => button.disabled)).toBe(true);

    comingSoonButtons.forEach((button) => fireEvent.click(button));
    expect(screen.queryByText("Registration page")).not.toBeInTheDocument();
  });
});
