/** A message sent from the public contact form. */
export interface ContactMessage {
  id: number;
  sender_name: string;
  sender_email: string;
  message: string;
  /** When the owner was emailed. Null while the email is pending, or if it failed. */
  notified_at: string | null;
  created_at: string;
}
