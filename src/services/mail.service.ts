import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import type { IMailPayload } from "../types/mail.payload.type.ts";

export class MailService {
  private createTransporter(): { transporter: Transporter; from: string } {
    const host = process.env["SMTP_HOST"] || "smtp.gmail.com";
    const port = process.env["SMTP_PORT"] ? Number(process.env["SMTP_PORT"]) : 587;
    const secure =
      process.env["SMTP_SECURE"] !== undefined
        ? process.env["SMTP_SECURE"] === "true"
        : port === 465;

    const user = process.env["SMTP_USER"] || process.env["EMAIL_USER"];
    const pass = process.env["SMTP_PASS"] || process.env["EMAIL_PASS"];
    const requireAuth = process.env["SMTP_AUTH"] !== "false";

    if (requireAuth && (!user || !pass)) {
      throw new Error(
        "SMTP_USER va SMTP_PASS .env faylida ko'rsatilishi kerak",
      );
    }

    const from =
      process.env["SMTP_FROM"] || user || "no-reply@zarba-erp.local";

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      ...(user && pass ? { auth: { user, pass } } : {}),
    });

    return { transporter, from };
  }

  async sendMail(payload: IMailPayload) {
    const { transporter, from } = this.createTransporter();
    const info = await transporter.sendMail({
      from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });
    console.log("Email sent:", info.messageId);
    return info;
  }
}
