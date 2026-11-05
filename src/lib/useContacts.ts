import { useEffect, useState } from 'react'
import { watchContacts, type Contact } from './contacts'

/** Every manager's sign-in address, live, keyed by uid. Owner only (rules). */
export function useContacts(): Map<string, Contact> | undefined {
  const [contacts, setContacts] = useState<Map<string, Contact> | undefined>(undefined)
  useEffect(() => watchContacts(setContacts), [])
  return contacts
}
