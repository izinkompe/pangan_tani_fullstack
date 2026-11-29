import type { ReactNode } from 'react'
import { connection } from 'next/server'

export async function DynamicSuspenseContent({ children }: { children: ReactNode }) {
  await connection()
  return children
}
