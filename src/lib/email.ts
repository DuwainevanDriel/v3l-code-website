import nodemailer from "nodemailer";

export type EmailMessage = {
  to: string;
  from: string;
  replyTo: string;
  subject: string;
  text: string;
};

export interface EmailProvider {
  send(message: EmailMessage): Promise<void>;
}

export type SmtpSettings = {
  host: string;
  port: number;
  user: string;
  pass: string;
};

export function smtpProvider(settings: SmtpSettings): EmailProvider {
  const transporter = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.port === 465,
    auth: { user: settings.user, pass: settings.pass },
  });
  return {
    async send(message) {
      await transporter.sendMail({
        from: message.from,
        to: message.to,
        replyTo: message.replyTo,
        subject: message.subject,
        text: message.text,
      });
    },
  };
}

export type EmailConfig = {
  provider: EmailProvider;
  to: string;
  from: string;
};

export function emailConfigFromEnv(
  env: Record<string, string | undefined>,
): EmailConfig | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = env;
  const to = env.CONTACT_TO_EMAIL;
  if (!SMTP_USER || !SMTP_PASS || !to) return null;
  return {
    provider: smtpProvider({
      host: SMTP_HOST || "smtp.gmail.com",
      port: Number(SMTP_PORT) || 465,
      user: SMTP_USER,
      pass: SMTP_PASS,
    }),
    to,
    from: env.CONTACT_FROM_EMAIL || SMTP_USER,
  };
}
