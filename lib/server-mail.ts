import { createClient } from "@supabase/supabase-js";
import nodemailer from "nodemailer";

/** Kun til bruk på serveren (API-ruter). Bruker hemmelige nøkler som aldri sendes til nettleseren. */

export function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function mailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function sendMail(recipients: string[], subject: string, text: string, url: string) {
  if (!mailConfigured() || recipients.length === 0) return { sent: 0 };
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const from = process.env.SMTP_FROM || process.env.SMTP_USER!;
  await transport.sendMail({
    from: `"Italia-turen" <${from}>`,
    to: from,
    bcc: recipients,
    subject: `Italia-turen: ${subject}`,
    text: `${text}\n\nÅpne siden: ${url}\n\nDu kan slå av varsler under «Min profil».`,
    html: `<p>${escapeHtml(text)}</p><p><a href="${escapeHtml(url)}">Åpne Italia-turen</a></p><p style="color:#888;font-size:12px">Du kan slå av varsler under «Min profil».</p>`,
  });
  return { sent: recipients.length };
}

export function siteUrl(request: Request): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, "");
}
