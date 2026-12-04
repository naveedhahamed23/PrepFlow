import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import authService from "../services/authService";
import { AuthProvider, useAuth } from "./AuthContext";

vi.mock("../services/authService", () => ({
  default: {
    getCurrentUser: vi.fn(),
    login: vi.fn(),
    loginWithGoogle: vi.fn(),
    register: vi.fn(),
  },
}));

const user = { id: "user-1", name: "Ada Learner", email: "ada@example.test" };

function AuthHarness({ method }) {
  const auth = useAuth();

  return (
    <div>
      <p>Current user: {auth.user?.name || "Signed out"}</p>
      <button type="button" onClick={() => auth[method]({ email: user.email, password: "password" })}>
        Sign in
      </button>
      <button type="button" onClick={auth.logout}>Log out</button>
    </div>
  );
}

describe("AuthContext logout", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.stubGlobal("chrome", undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ["email/password", "login"],
    ["Google", "loginWithGoogle"],
  ])("clears the %s session and allows signing in again", async (_provider, method) => {
    authService[method].mockResolvedValue({
      data: { token: "prepflow-session", user },
    });
    render(
      <AuthProvider>
        <AuthHarness method={method} />
      </AuthProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Current user: Ada Learner")).toBeInTheDocument();

    localStorage.setItem("prepflow_ai_conversations", JSON.stringify([{ message: "private chat" }]));
    localStorage.setItem("prepflow_ai_active", "conversation-1");
    localStorage.setItem("prepflow.study-planner.focus-session.v1", JSON.stringify({ status: "running" }));

    fireEvent.click(screen.getByRole("button", { name: "Log out" }));

    await waitFor(() => expect(screen.getByText("Current user: Signed out")).toBeInTheDocument());
    for (const key of [
      "prepflow_token",
      "prepflow_user",
      "prepflow_ai_conversations",
      "prepflow_ai_active",
      "prepflow.study-planner.focus-session.v1",
    ]) {
      expect(localStorage.getItem(key)).toBeNull();
    }

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Current user: Ada Learner")).toBeInTheDocument();
    expect(localStorage.getItem("prepflow_token")).toBe("prepflow-session");
  });

  it("asks the companion extension to remove its copied PrepFlow token", () => {
    const sendMessage = vi.fn((_extensionId, _message, callback) => callback({ success: true }));
    vi.stubGlobal("chrome", { runtime: { sendMessage, lastError: null } });

    render(
      <AuthProvider>
        <AuthHarness method="login" />
      </AuthProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Log out" }));

    expect(sendMessage).toHaveBeenCalledWith(
      "mimopmmkbmcjdpobamkkbbpbgcapnegf",
      { type: "PREPFLOW_LOGOUT" },
      expect.any(Function),
    );
  });

  it("clears restored authentication state when a cached page has no token", async () => {
    localStorage.setItem("prepflow_token", "prepflow-session");
    authService.getCurrentUser.mockResolvedValue({ data: user });
    render(
      <AuthProvider>
        <AuthHarness method="login" />
      </AuthProvider>,
    );

    expect(await screen.findByText("Current user: Ada Learner")).toBeInTheDocument();
    localStorage.removeItem("prepflow_token");
    const pageShow = new Event("pageshow");
    Object.defineProperty(pageShow, "persisted", { value: true });
    window.dispatchEvent(pageShow);

    await waitFor(() => expect(screen.getByText("Current user: Signed out")).toBeInTheDocument());
    expect(localStorage.getItem("prepflow_user")).toBeNull();
  });
});
