import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SocialLoginButtons from "./SocialLoginButtons";

describe("SocialLoginButtons", () => {
  let googleApi;

  beforeEach(() => {
    vi.stubEnv("VITE_GOOGLE_CLIENT_ID", "test-web-client-id");
    googleApi = {
      accounts: {
        id: {
          initialize: vi.fn(),
          renderButton: vi.fn(),
          cancel: vi.fn(),
        },
      },
    };
    window.google = googleApi;
  });

  afterEach(() => {
    delete window.google;
    vi.unstubAllEnvs();
  });

  it("passes the Google ID token to its authentication handler", async () => {
    const onCredential = vi.fn().mockResolvedValue(undefined);
    render(<SocialLoginButtons onCredential={onCredential} />);

    await waitFor(() => expect(googleApi.accounts.id.renderButton).toHaveBeenCalled());
    const { callback } = googleApi.accounts.id.initialize.mock.calls[0][0];

    fireEvent.pointerDown(screen.getByTestId("google-signin-widget"));
    await act(async () => callback({ credential: "signed-google-id-token" }));

    expect(onCredential).toHaveBeenCalledWith("signed-google-id-token");
  });

  it("allows a pending Google prompt to be cancelled", async () => {
    render(<SocialLoginButtons onCredential={vi.fn()} />);
    await waitFor(() => expect(googleApi.accounts.id.renderButton).toHaveBeenCalled());

    fireEvent.pointerDown(screen.getByTestId("google-signin-widget"));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(googleApi.accounts.id.cancel).toHaveBeenCalledOnce();
    expect(screen.getByRole("alert")).toHaveTextContent("cancelled");
  });
});
