import 'server-only'
import { revalidateTag } from 'next/cache'
import { buildKvKey, deleteKvKey } from '@/lib/server/cache/kv-cache'

export async function invalidateOrderCaches(offerId: string, userIds: string[]): Promise<void> {
  const tasks: Promise<unknown>[] = [
    deleteKvKey(buildKvKey('offers', 'detail', offerId)),
    deleteKvKey(buildKvKey('offers', 'expiring-soon')),
    deleteKvKey(buildKvKey('offers', 'list', 'default')),
  ]
  for (const userId of userIds) {
    tasks.push(deleteKvKey(buildKvKey('notif', 'unread', userId)))
  }
  await Promise.all(tasks)
  revalidateTag('offers', 'max')
}
