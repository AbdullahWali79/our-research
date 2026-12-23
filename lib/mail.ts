import nodemailer from "nodemailer";

export const mailConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASSWORD);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Sends through Gmail with an App Password. Returns false (never throws) when mail is off or fails. */
export async function sendMail(to: string, subject: string, lines: string[], link?: string) {
  if (!mailConfigured()) return false;
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com", port: 465, secure: true,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
  try {
    await transport.sendMail({
      from: `"Our Research Group" <${process.env.SMTP_USER}>`,
      to,
      subject: subject.replace(/[\r\n]+/g, " "),
      text: [...lines, ...(link ? [link] : [])].join("\n\n"),
      html: lines.map((l) => `<p>${esc(l)}</p>`).join("") + (link ? `<p><a href="${esc(link)}">Open Our Research Group</a></p>` : ""),
    });
    return true;
  } catch (e) {
    console.error("[mail] send failed", e instanceof Error ? e.message : e);
    return false;
  }
}
