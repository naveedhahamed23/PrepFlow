import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import authService from "../../services/authService";
import { AuthProvider } from "../../context/AuthContext";
import ProtectedRoute from "../ProtectedRoute";
import Topbar from "./Topbar";

vi.mock("../../services/authService", () => ({
  default: {
    getCurrentUser: vi.fn(),
    login: vi.fn(),
    loginWithGoogle: vi.fn(),
    register: vi.fn(),
  },
}));

vi.mock("../../context/CommandPaletteContext", () => ({
  useCommandPalette: () => ({ setOpen: vi.fn() }),
}));

const user = { id: "user-1", name: "Ada Learner", email: "ada@example.test" };

function NavigationControls() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <>
      <output data-testid="current-path">{location.pathname}</output>
      <button type="button" onClick={() => navigate(-1)}>Browser back</button>
    </>
  );
}

function PrivatePage() {
  return (
    <>
      <Topbar />
      <p>Private account data</p>
    </>
  );
}

describe("Topbar logout", () => {
  it("logs out from the profile menu and blocks protected history entries", async () => {
    localStorage.clear();
    localStorage.setItem("prepflow_token", "prepflow-session");
    authService.getCurrentUser.mockResolvedValue({ data: user });

    render(
      <MemoryRouter initialEntries={["/app/previous", "/app"]}>
        <AuthProvider>
          <NavigationControls />
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/app" element={<PrivatePage />} />
              <Route path="/app/previous" element={<PrivatePage />} />
            </Route>
            <Route path="/login" element={<p>Login page</p>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText("Private account data")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open account menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));

    expect(await screen.findByText("Login page")).toBeInTheDocument();
    expect(screen.queryByText("Private account data")).not.toBeInTheDocument();
    expect(localStorage.getItem("prepflow_token")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Browser back" }));
    await waitFor(() => expect(screen.getByTestId("current-path")).toHaveTextContent("/login"));
    expect(screen.queryByText("Private account data")).not.toBeInTheDocument();
  });
});
