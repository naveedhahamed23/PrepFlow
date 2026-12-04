import { useEffect, useRef, useState } from "react";

const GOOGLE_ID_SCRIPT = "https://accounts.google.com/gsi/client";
const GOOGLE_SIGN_IN_TIMEOUT_MS = 120000;
let googleScriptPromise;

function loadGoogleIdentityServices() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  if (googleScriptPromise) return googleScriptPromise;

  googleScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GOOGLE_ID_SCRIPT;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google);
      } else {
        googleScriptPromise = undefined;
        reject(new Error("Google Sign-In could not be initialized."));
      }
    };
    script.onerror = () => {
      googleScriptPromise = undefined;
      reject(new Error("Google Sign-In could not be loaded. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });

  return googleScriptPromise;
}

export default function SocialLoginButtons({ onCredential, onError, disabled = false }) {
  const buttonRef = useRef(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const timeoutRef = useRef(null);
  const focusTimeoutRef = useRef(null);
  const cancelledRef = useRef(false);
  const providerPendingRef = useRef(false);
  const beginSignInRef = useRef(() => {});
  const cancelSignInRef = useRef(() => {});
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  onCredentialRef.current = onCredential;
  onErrorRef.current = onError;

  useEffect(() => {
    let active = true;
    let cleanupWindowListeners = () => {};
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
    if (!clientId) {
      setLoading(false);
      setError("Google Sign-In is not configured.");
      return undefined;
    }

    loadGoogleIdentityServices()
      .then((google) => {
        if (!active || !buttonRef.current) return;
        google.accounts.id.initialize({
          client_id: clientId,
          auto_select: false,
          callback: async ({ credential }) => {
            if (cancelledRef.current) return;
            cancelledRef.current = true;
            providerPendingRef.current = false;
            window.clearTimeout(timeoutRef.current);
            setSigningIn(false);
            setError("");
            if (!credential) {
              setError("Google did not return an ID token. Please try again.");
              return;
            }

            setSubmitting(true);
            try {
              await onCredentialRef.current(credential);
            } catch (requestError) {
              const message = requestError?.response?.data?.message
                || requestError?.message
                || "Google Sign-In failed. Please try again.";
              setError(message);
              onErrorRef.current?.(requestError);
            } finally {
              setSubmitting(false);
            }
          },
        });
        google.accounts.id.renderButton(buttonRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "left",
          width: Math.min(360, Math.floor(buttonRef.current.clientWidth || 360)),
        });
        const handleWindowBlur = () => beginSignInRef.current();
        const handleWindowFocus = () => {
          window.clearTimeout(focusTimeoutRef.current);
          if (providerPendingRef.current) {
            focusTimeoutRef.current = window.setTimeout(() => {
              if (providerPendingRef.current) cancelSignInRef.current();
            }, 500);
          }
        };
        window.addEventListener("blur", handleWindowBlur);
        window.addEventListener("focus", handleWindowFocus);
        setLoading(false);

        cleanupWindowListeners = () => {
          window.removeEventListener("blur", handleWindowBlur);
          window.removeEventListener("focus", handleWindowFocus);
        };
      })
      .catch((loadError) => {
        if (!active) return;
        setLoading(false);
        setError(loadError.message || "Google Sign-In could not be loaded.");
        onErrorRef.current?.(loadError);
      });

    return () => {
      active = false;
      cleanupWindowListeners?.();
      window.clearTimeout(timeoutRef.current);
      window.clearTimeout(focusTimeoutRef.current);
    };
  }, []);

  const beginSignIn = () => {
    if (disabled || loading || signingIn || submitting) return;
    cancelledRef.current = false;
    providerPendingRef.current = true;
    setSigningIn(true);
    setError("");
    window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      cancelledRef.current = true;
      providerPendingRef.current = false;
      setSigningIn(false);
      setError("Google Sign-In timed out or was cancelled. Please try again.");
    }, GOOGLE_SIGN_IN_TIMEOUT_MS);
  };

  const cancelSignIn = () => {
    cancelledRef.current = true;
    providerPendingRef.current = false;
    window.clearTimeout(timeoutRef.current);
    window.google?.accounts?.id?.cancel();
    setSigningIn(false);
    setError("Google Sign-In was cancelled.");
  };

  beginSignInRef.current = beginSignIn;
  cancelSignInRef.current = cancelSignIn;

  return (
    <div className="space-y-2" aria-busy={loading || signingIn || submitting}>
      <div
        ref={buttonRef}
        className={`flex min-h-11 justify-center ${disabled || loading || submitting ? "pointer-events-none opacity-60" : ""}`}
        onPointerDownCapture={beginSignIn}
        data-testid="google-signin-widget"
      />
      {loading && <p className="text-center text-xs text-text-muted" role="status">Loading Google Sign-In…</p>}
      {(signingIn || submitting) && (
        <div className="flex items-center justify-center gap-3 text-xs text-text-muted" role="status">
          <span>{submitting ? "Signing in to PrepFlow…" : "Complete sign-in with Google."}</span>
          {signingIn && (
            <button type="button" className="font-medium text-primary hover:underline" onClick={cancelSignIn}>
              Cancel
            </button>
          )}
        </div>
      )}
      {error && <p className="text-center text-xs text-danger" role="alert">{error}</p>}
    </div>
  );
}
