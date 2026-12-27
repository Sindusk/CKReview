// components/LegalPage.tsx
//
// Shell for the plain-text policy pages (app/privacy, app/terms). Google
// requires a public home page, privacy policy and terms of service on the
// authorized domain before the shared Google sign-in (lib/google-auth.ts)
// can be published, and they cover every consistencykings.com app that
// uses the shared account, not just this one.

import type { ReactNode } from "react";
import { Panel } from "./ui/Panel";

export const CONTACT_URL = "https://github.com/Sindusk/CKReview/issues";
export const LAST_UPDATED = "October 29, 2026";

export default function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="ck-app ck-legal">
      <div className="ck-legal__column">
        <a href="/" className="ck-btn ck-btn--md">← Consistency Kings</a>
        <Panel diamondBottom>
          <header>
            <h1>{title}</h1>
            <p>Last updated {LAST_UPDATED}</p>
          </header>
          <article>{children}</article>
        </Panel>
      </div>
    </main>
  );
}
