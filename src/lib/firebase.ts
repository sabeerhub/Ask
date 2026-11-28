import { initializeApp } from 'firebase/app'
import type { FirebaseApp } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import type { Auth, User } from 'firebase/auth'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import type { Firestore, Timestamp } from 'firebase/firestore'

export type Profile = {
  created_at: string
  id: string
  username: string
}

export type Message = {
  body: string
  created_at: string
  id: string
  is_read: boolean
  profile_id: string
  reply: string | null
  username: string
}

type ProfileDoc = {
  createdAt: Timestamp | null
  username: string
}

type MessageDoc = {
  body: string
  createdAt: Timestamp | null
  isRead: boolean
  profileId: string
  reply: string | null
  username: string
}

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
}

const configured =
  Boolean(config.apiKey) &&
  Boolean(config.authDomain) &&
  Boolean(config.projectId) &&
  Boolean(config.storageBucket) &&
  Boolean(config.messagingSenderId) &&
  Boolean(config.appId)

let app: FirebaseApp | null = null
let auth: Auth | null = null
let db: Firestore | null = null

if (configured) {
  app = initializeApp(config)
  auth = getAuth(app)
  db = getFirestore(app)
}

/** False until all six VITE_FIREBASE_* values are set. */
export function isConfigured(): boolean {
  return configured && app !== null && auth !== null && db !== null
}

export const FIREBASE_TIMEOUT_MS = 8000

/**
 * Run a Firebase promise with a timeout so a slow or broken network
 * never hangs the page forever. Throws a TimeoutError on expiry.
 */
export async function withTimeout<T>(
  promise: PromiseLike<T>,
  ms: number = FIREBASE_TIMEOUT_MS,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(new Error('Request timed out. Please try again.'))
        }, ms)
      }),
    ])
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer)
    }
  }
}

function requireDb(): Firestore {
  if (db === null) {
    throw new Error('Ask is not set up yet. The site owner needs to add the Firebase details.')
  }
  return db
}

function requireAuth(): Auth {
  if (auth === null) {
    throw new Error('Ask is not set up yet. The site owner needs to add the Firebase details.')
  }
  return auth
}

function toIso(value: Timestamp | null | undefined): string {
  if (value === null || value === undefined) {
    return new Date().toISOString()
  }
  return value.toDate().toISOString()
}

function toProfile(id: string, data: ProfileDoc): Profile {
  return { created_at: toIso(data.createdAt), id, username: data.username }
}

function toMessage(id: string, data: MessageDoc): Message {
  return {
    body: data.body,
    created_at: toIso(data.createdAt),
    id,
    is_read: data.isRead,
    profile_id: data.profileId,
    reply: data.reply ?? null,
    username: data.username,
  }
}

/** Listen for sign in and sign out. Returns an unsubscribe function. */
export function onAuthChange(callback: (user: User | null) => void): () => void {
  if (auth === null) {
    callback(null)
    return () => undefined
  }
  return onAuthStateChanged(auth, callback)
}

export async function signUp(email: string, password: string): Promise<User> {
  const authInstance = requireAuth()
  const credential = await withTimeout(
    createUserWithEmailAndPassword(authInstance, email, password),
  )
  return credential.user
}

export async function signIn(email: string, password: string): Promise<User> {
  const authInstance = requireAuth()
  const credential = await withTimeout(
    signInWithEmailAndPassword(authInstance, email, password),
  )
  return credential.user
}

export async function signOutUser(): Promise<void> {
  const authInstance = requireAuth()
  await withTimeout(signOut(authInstance))
}

/** Find a profile by its username. Null when no one has that username. */
export async function getProfileByUsername(username: string): Promise<Profile | null> {
  const dbInstance = requireDb()
  const snapshot = await withTimeout(
    getDocs(
      query(collection(dbInstance, 'profiles'), where('username', '==', username)),
    ),
  )
  if (snapshot.empty) {
    return null
  }
  const first = snapshot.docs[0]
  if (first === undefined) {
    return null
  }
  return toProfile(first.id, first.data() as ProfileDoc)
}

/** Find a profile by its user id. Null when the user has no profile yet. */
export async function getProfileById(userId: string): Promise<Profile | null> {
  const dbInstance = requireDb()
  const snapshot = await withTimeout(getDoc(doc(dbInstance, 'profiles', userId)))
  if (!snapshot.exists()) {
    return null
  }
  return toProfile(snapshot.id, snapshot.data() as ProfileDoc)
}

/**
 * Claim a username for a user. Throws an Error with message 'taken'
 * when the username is already used by someone else.
 */
export async function claimUsername(userId: string, username: string): Promise<void> {
  const dbInstance = requireDb()
  const existing = await getProfileByUsername(username)
  if (existing !== null) {
    throw new Error('taken')
  }
  await withTimeout(
    setDoc(doc(dbInstance, 'profiles', userId), {
      createdAt: serverTimestamp(),
      username,
    }),
  )
}

/** All messages for one owner, newest first. Sorted in the browser, so no Firestore composite index is needed. */
export async function getMessagesForUser(userId: string): Promise<Message[]> {
  const dbInstance = requireDb()
  const snapshot = await withTimeout(
    getDocs(
      query(collection(dbInstance, 'messages'), where('profileId', '==', userId)),
    ),
  )
  const messages = snapshot.docs.map((entry) =>
    toMessage(entry.id, entry.data() as MessageDoc),
  )
  messages.sort((a, b) => b.created_at.localeCompare(a.created_at))
  return messages
}

/** Send an anonymous message. No login is needed. The sender is never stored. */
export async function createMessage(
  profileId: string,
  username: string,
  body: string,
): Promise<void> {
  const dbInstance = requireDb()
  await withTimeout(
    addDoc(collection(dbInstance, 'messages'), {
      body,
      createdAt: serverTimestamp(),
      isRead: false,
      profileId,
      reply: null,
      username,
    }),
  )
}

/** Update only a reply or the read flag on a message. The owner only, enforced by Firestore Rules. */
export async function updateMessage(
  messageId: string,
  updates: { isRead?: boolean; reply?: string | null },
): Promise<void> {
  const dbInstance = requireDb()
  const data: { isRead?: boolean; reply?: string | null } = {}
  if (updates.isRead !== undefined) {
    data.isRead = updates.isRead
  }
  if (updates.reply !== undefined) {
    data.reply = updates.reply
  }
  await withTimeout(updateDoc(doc(dbInstance, 'messages', messageId), data))
}

export async function deleteMessage(messageId: string): Promise<void> {
  const dbInstance = requireDb()
  await withTimeout(deleteDoc(doc(dbInstance, 'messages', messageId)))
}
