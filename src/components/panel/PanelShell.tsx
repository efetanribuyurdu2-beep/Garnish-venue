"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { LogoMark } from "@/core/components/Logo";
import { db, signOut } from "@/lib/panel/db";
import { safeNext } from "@/lib/panel/labels";
import { supabaseConfigured } from "@/lib/supabase/env";

const configured = supabaseConfigured();
const UserCtx = createContext<{ id: string; email: string } | null>(null);
export const usePanelUser = () => useContext(UserCtx);

/** The bar panel's frame: keeps signed-out visitors on the sign-in page, shows who is signed in. */
export function PanelShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; email: string } | null | undefined>(undefined);

  useEffect(() => {
    if (!configured) return setUser(null);
    db()
      .auth.getSession()
      .then(({ data }) => setUser(data.session ? { id: data.session.user.id, email: data.session.user.email ?? "" } : null));
    const { data } = db().auth.onAuthStateChange((_e, s) => setUser(s ? { id: s.user.id, email: s.user.email ?? "" } : null));
    return () => data.subscription.unsubscribe();
  }, []);

  const onSignIn = path.startsWith("/panel/giris");
  // an invitation link opens for everyone: it says what it is before asking anyone to sign in;
  // an email's link and the new-password page say themselves when the link did not work
  const open = onSignIn || path.startsWith("/panel/davet/") || path.startsWith("/panel/dogrula") || path.startsWith("/panel/sifre");
  useEffect(() => {
    if (user === null && !open) router.replace("/panel/giris");
    // after signing in, go where the sign-in page was asked to send you (an invitation, say)
    if (user && onSignIn) router.replace(safeNext(new URLSearchParams(location.search).get("next")));
  }, [user, onSignIn, open, router]);

  return (
    <div className="pn">
      <header className="pn-top">
        <Link href="/panel" className="pn-brand">
          <LogoMark size={30} />
          <span>
            GARNISH <em>Bar Paneli</em>
          </span>
        </Link>
        {user && (
          <div className="pn-who">
            <span className="pn-email">{user.email}</span>
            <Link className="pn-link" href="/panel/sifre">
              Şifre
            </Link>
            <button
              className="pn-link"
              onClick={async () => {
                await signOut();
                router.replace("/panel/giris");
              }}
            >
              Çıkış
            </button>
          </div>
        )}
      </header>
      <main className="pn-main">
        {!configured ? (
          <div className="pn-empty">
            <h1>Panel henüz bağlı değil</h1>
            <p>Supabase ayarları (NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY) eklenince panel açılır.</p>
          </div>
        ) : user === undefined || (user === null && !open) || (user && onSignIn) ? (
          <div className="pn-loading" aria-busy="true">
            <LogoMark size={44} />
          </div>
        ) : (
          <UserCtx.Provider value={user ?? null}>{children}</UserCtx.Provider>
        )}
      </main>
    </div>
  );
}
