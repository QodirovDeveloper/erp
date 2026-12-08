import eskizProvierConfig from "./eskiz.sms.ts";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const mailConfig = {
  subject: "ZARBA o'quv markazi - Shaxsiy kabinet ma'lumotlari",
  message: (username: string, password: string) =>
    eskizProvierConfig.message(username, password),
  html: (username: string, password: string) => {
    const text = eskizProvierConfig.message(username, password);
    return `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
        <p>${escapeHtml(text)}</p>
      </div>
    `.trim();
  },
};

export default mailConfig;
