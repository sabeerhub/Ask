import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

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
}

export type Database = {
  public: {
    CompositeTypes: Record<string, never>
    Enums: Record<string, never>
    Functions: Record<string, never>
    Tables: {
      messages: {
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_read?: boolean
          profile_id: string
          reply?: string | null
        }
        Relationships: [
          {
            columns: ['profile_id']
            foreignKeyName: 'messages_profile_id_fkey'
            isOneToOne: false
            referencedColumns: ['id']
            referencedRelation: 'profiles'
          },
        ]
        Row: Message
        Update: { body?: string; is_read?: boolean; reply?: string | null }
      }
      profiles: {
        Insert: { created_at?: string; id: string; username: string }
        Relationships: []
        Row: Profile
        Update: { username?: string }
      }
    }
    Views: Record<string, never>
  }
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

let client: SupabaseClient<Database> | null = null

if (url && anonKey) {
  client = createClient<Database>(url, anonKey)
}

/** Null until VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set. */
export function getSupabase(): SupabaseClient<Database> | null {
  return client
}

export function isConfigured(): boolean {
  return client !== null
}

export const SUPABASE_TIMEOUT_MS = 8000

/**
 * Run a Supabase promise with a timeout so a slow or broken network
 * never hangs the page forever. Throws a TimeoutError on expiry.
 */
export async function withTimeout<T>(
  promise: PromiseLike<T>,
  ms: number = SUPABASE_TIMEOUT_MS,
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
