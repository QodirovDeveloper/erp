import axios from "axios";
import type { ISmsPayload } from "../types/sms.payload.type.ts";

export class EskizService {
  private getConfig() {
    const baseUrl = process.env["ESKIZ_URL"];
    const eskizEmail = process.env["ESKIZ_EMAIL"];
    const eskizSecretKey = process.env["ESKIZ_SECRET_KEY"];

    if (!baseUrl || !eskizEmail || !eskizSecretKey) {
      throw new Error(
        "ESKIZ_URL, ESKIZ_EMAIL va ESKIZ_SECRET_KEY .env faylida ko'rsatilishi kerak",
      );
    }

    return {
      tokenUrl: `${baseUrl}/auth/login`,
      sendSmsUrl: `${baseUrl}/message/sms/send`,
      eskizEmail,
      eskizSecretKey,
    };
  }

  async getToken(): Promise<string> {
    const { tokenUrl, eskizEmail, eskizSecretKey } = this.getConfig();
    const formData = new FormData();
    formData.append("email", eskizEmail);
    formData.append("password", eskizSecretKey);
    const { data } = await axios.post(tokenUrl, formData);
    return data.data.token as string;
  }

  async sendSms(payload: ISmsPayload) {
    const { sendSmsUrl } = this.getConfig();
    const token = await this.getToken();
    const formData = new FormData();
    formData.append("mobile_phone", payload.mobile_phone);
    formData.append("message", payload.message);
    formData.append("from", payload.from);

    const { data } = await axios.post(sendSmsUrl, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log("SMS sent:", data);
    return data;
  }
}
