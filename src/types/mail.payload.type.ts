export interface IMailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}
