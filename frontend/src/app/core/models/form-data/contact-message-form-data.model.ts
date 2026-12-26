export interface ContactMessageFormData {
  name: string;
  email: string;
  message: string;
  /** Hidden field. Only bots fill it in, and the server drops those messages. */
  website: string;
}
