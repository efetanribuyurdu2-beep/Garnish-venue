"use client";

import type { MenuLang } from "@/core/types";
import Link from "next/link";
import { useState } from "react";

/** What a print records for the panel: which bar, in which language, on which paper (0007_compliance.sql). */
export interface PrintRecord {
  venueId: string;
  lang: MenuLang;
  paper: "world" | "light";
}

/**
 * The toolbar above a printable page (hidden on paper): print / save as PDF, and the page's options.
 * With `record`, a member of the bar signed in to the panel has the print recorded, so the panel
 * knows when the list at the door was printed and what changed since. Anyone else just prints.
 */
export function PrintBar({ back, title, record, children }: { back?: string; title: string; record?: PrintRecord; children?: React.ReactNode }) {
  const [note, setNote] = useState("");
  const print = async () => {
    if (record) {
      try {
        const { supabaseBrowser } = await import("@/lib/supabase/browser");
        const c = supabaseBrowser();
        const { data } = await c.auth.getSession();
        if (data.session) {
          // never hold the print dialog up for long
          const r = await Promise.race([
            c.rpc("record_print", { p_venue: record.venueId, p_lang: record.lang, p_paper: record.paper }),
            new Promise<null>((res) => setTimeout(() => res(null), 2500)),
          ]);
          if (r && !r.error) setNote("Basım panele kaydedildi");
        }
      } catch {
        // not configured, offline: printing still works
      }
    }
    window.print();
  };
  return (
    <div className="pr-bar">
      {back && (
        <Link href={back} className="pr-back">
          ← Panel
        </Link>
      )}
      <span className="pr-title">{title}</span>
      <div className="pr-opts">{children}</div>
      {note && (
        <span className="pr-recorded" role="status">
          ✓ {note}
        </span>
      )}
      <button className="btn" onClick={print}>
        Yazdır · PDF kaydet
      </button>
    </div>
  );
}
