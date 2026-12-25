import { Contact } from '../types/launcher';

/** Finds a contact by number. The last 9 digits match with and without the country code. */
export function findContactByPhone(contacts: Contact[], phone: string): Contact | undefined {
  const key = (value: string) => value.replace(/\D/g, '').slice(-9);
  const wanted = key(phone);
  return wanted.length >= 7 ? contacts.find((c) => key(c.phone) === wanted) : undefined;
}
