import "server-only";
import nodemailer from "nodemailer";

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
}: {
  to: string;
  name: string;
  resetUrl: string;
}) {
  if (!isSmtpConfigured()) {
    throw new Error("SMTP belum dikonfigurasi");
  }

  const host = process.env.SMTP_HOST!;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === "true";
  const user = process.env.SMTP_USER!;
  const pass = process.env.SMTP_PASS!;
  const from = process.env.SMTP_FROM || `EventWisata <${user}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  const safeName = name
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  await transporter.sendMail({
    from,
    to,
    subject: "Reset Password Akun EventWisata",
    text: [
      `Halo ${name},`,
      "",
      "Kami menerima permintaan untuk mereset password akun EventWisata Anda.",
      "Silakan buka tautan berikut untuk membuat password baru (berlaku selama 30 menit):",
      "",
      resetUrl,
      "",
      "Jika Anda tidak merasa meminta reset password, abaikan email ini.",
    ].join("\n"),
    html: `
      <div style="font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a;">
        <h2 style="margin: 0 0 12px; color: #0f766e;">🌴 EventWisata</h2>
        <p style="margin: 0 0 12px;">Halo <strong>${safeName}</strong>,</p>
        <p style="margin: 0 0 20px; line-height: 1.6; color: #334155;">
          Kami menerima permintaan untuk mereset password akun EventWisata Anda.
          Klik tombol di bawah ini untuk membuat password baru. Tautan ini berlaku selama <strong>30 menit</strong>.
        </p>
        <p style="margin: 0 0 20px;">
          <a href="${resetUrl}" style="display: inline-block; background: #0f766e; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600;">
            Reset Password
          </a>
        </p>
        <p style="margin: 0 0 8px; font-size: 13px; color: #64748b;">
          Atau salin tautan berikut ke browser Anda:
        </p>
        <p style="margin: 0 0 20px; font-size: 13px; word-break: break-all;">
          <a href="${resetUrl}" style="color: #0f766e;">${resetUrl}</a>
        </p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="margin: 0; font-size: 12px; color: #94a3b8;">
          Jika Anda tidak merasa meminta reset password, abaikan email ini.
        </p>
      </div>
    `,
  });
}
