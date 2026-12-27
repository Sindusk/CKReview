"use client";

// app/ckreview/callback/page.tsx
//
// WarcraftLogs OAuth callback.
// WCL redirects here after the user approves access:
//   http://(IP)/ckreview/callback?code=AUTH_CODE
//
// This page:
//   1. Reads `code` from the query string
//   2. Exchanges it for tokens via PKCE (exchangeCodeForTokens)
//   3. Redirects to / on success, or shows an error on failure

import { useEffect, useState } from "react";
import { useRouter }           from "next/navigation";
import { exchangeCodeForTokens } from "@/lib/log-auth";

import LogConnectionStatus, { type ConnectionStatus } from "@/components/LogConnectionStatus";

export default function WCLCallbackPage() {
  const router = useRouter();
  const [status,  setStatus]  = useState<ConnectionStatus>("exchanging");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code   = params.get("code");
    const error  = params.get("error");

    if (error) {
      setStatus("error");
      setMessage(`WarcraftLogs denied access: ${error}`);
      return;
    }

    if (!code) {
      setStatus("error");
      setMessage("No authorization code found in the callback URL.");
      return;
    }

    exchangeCodeForTokens(code)
      .then(() => {
        setStatus("success");
        // Brief pause so the user sees confirmation, then go home
        setTimeout(() => router.replace("/"), 1200);
      })
      .catch((err: unknown) => {
        setStatus("error");
        setMessage(err instanceof Error ? err.message : String(err));
      });
  }, [router]);

  return (
    <LogConnectionStatus
      provider="Warcraft Logs"
      status={status}
      message={message}
      onBack={() => router.replace("/")}
    />
  );
}
