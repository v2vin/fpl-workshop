import type { User } from 'firebase/auth'
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  type FirestoreDataConverter,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from './firebase'

/**
 * `contacts/{uid}` — the manager's Google sign-in address, so the owner can email a winner their
 * code. Kept apart from `managers/*`, which every signed-in user can read: only the owner and the
 * manager themself read this one.
 */
export interface Contact {
  uid: string
  email: string
  /** ISO string, UTC. */
  updatedAt: string
}

const converter: FirestoreDataConverter<Contact> = {
  toFirestore: (c) => {
    const data: Record<string, unknown> = { ...c }
    delete data.uid
    return data
  },
  fromFirestore: (snap) => {
    const d = snap.data()
    return {
      uid: snap.id,
      email: typeof d.email === 'string' ? d.email : '',
      updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : '',
    }
  },
}

const contactRef = (uid: string) => doc(db, 'contacts', uid).withConverter(converter)

/**
 * Saves the signed-in user's verified Google address, only when it is new or has changed.
 * Rule: `contacts/{uid}` written only by that uid, and only with the address on their sign-in.
 */
export async function saveContact(user: User): Promise<void> {
  if (!user.email || !user.emailVerified) return
  const ref = contactRef(user.uid)
  const snap = await getDoc(ref)
  if (snap.exists() && snap.data().email === user.email) return
  await setDoc(ref, { uid: user.uid, email: user.email, updatedAt: new Date().toISOString() })
}

/** Every contact, live, keyed by uid. Rule: `contacts` read by the owner only. */
export function watchContacts(onChange: (contacts: Map<string, Contact>) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'contacts').withConverter(converter),
    (snap) => onChange(new Map(snap.docs.map((d) => [d.id, d.data()]))),
    (err) => console.error('contacts snapshot failed', err),
  )
}
