// Writes the Supabase Auth email templates (Turkish, Garnish Venue's paper) to supabase/templates, and their
// subjects to supabase/templates/subjects.json. Local Supabase reads them through supabase/config.toml; for the
// production project they are pasted into Authentication → Emails, or sent with the Management API (CLAUDE.md).
//   node --import ./tests/support/alias.mjs scripts/email-templates.mjs
import { writeFileSync } from "node:fs";
import { AUTH_KINDS, authEmail } from "../src/lib/email/templates.ts";

const subjects = {};
for (const kind of AUTH_KINDS) {
  const { subject, html } = authEmail(kind);
  writeFileSync(new URL(`../supabase/templates/${kind}.html`, import.meta.url), html);
  subjects[kind] = subject;
}
writeFileSync(new URL("../supabase/templates/subjects.json", import.meta.url), JSON.stringify(subjects, null, 2) + "\n");
console.log(`wrote ${AUTH_KINDS.length} templates: ${AUTH_KINDS.join(", ")}`);
