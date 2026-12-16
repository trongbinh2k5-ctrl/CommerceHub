import { useRef } from 'react';
import { Outlet } from 'react-router-dom';
import { ChatWidget } from '../Chat';
import { CompareDock } from '../Compare';
import { usePageMotion } from '../usePageMotion';
import { CredentialGate } from '../StaffOnboarding';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

export function Layout() {
  const content = useRef<HTMLDivElement>(null);
  usePageMotion(content);
  return (
    <>
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <div ref={content} className="page-content">
          <CredentialGate>
            <Outlet />
          </CredentialGate>
        </div>
      </main>
      <SiteFooter />
      <CompareDock />
      <ChatWidget />
    </>
  );
}
