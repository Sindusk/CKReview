"use client";

// app/ckreview/ffcallback/page.tsx
//
// FFLogs OAuth callback.
// FFLogs redirects here after the user approves access:
//   http://consistencykings/ckreview/ffcallback?code=AUTH_CODE
//
// This page:
//   1. Reads `code` from the query string
//   2. Exchanges it for tokens via PKCE (exchangeFFCodeForTokens)
//   3. Redirects to / on success, or shows an error on failure

import { useEffect, useState } from "react";
import { useRouter }           from "next/navigation";
import { exchangeFFCodeForTokens } from "@/lib/log-auth";

import LogConnectionStatus, { type ConnectionStatus } from "@/components/LogConnectionStatus";

export default function FFLogsCallbackPage() {
  const router = useRouter();
  const [status,  setStatus]  = useState<ConnectionStatus>("exchanging");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code   = params.get("code");
    const error  = params.get("error");

    if (error) {
      setStatus("error");
      setMessage(`FFLogs denied access: ${error}`);
      return;
    }

    if (!code) {
      setStatus("error");
      setMessage("No authorization code found in the callback URL.");
      return;
    }

    exchangeFFCodeForTokens(code)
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
      provider="FF Logs"
      status={status}
      message={message}
      onBack={() => router.replace("/")}
    />
  );
}
