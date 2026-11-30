'use client'

import type { ComponentProps } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getUserInitials, isSafeAvatarUrl } from '@/lib/data/profile-helpers'
import { useProfileAvatarDraft } from '@/stores/use-profile-avatar-draft'

interface ProfileAvatarProps extends Pick<ComponentProps<typeof Avatar>, 'className' | 'size'> {
  userId?: string
  name: string
  avatarUrl?: string
  fallbackClassName?: string
}

export function ProfileAvatar({
  userId,
  name,
  avatarUrl,
  fallbackClassName,
  ...avatarProps
}: ProfileAvatarProps) {
  const draft = useProfileAvatarDraft((value) => (value?.userId === userId ? value : null))
  const source = isSafeAvatarUrl(draft ? draft.avatarUrl : avatarUrl)

  return (
    <Avatar key={source ? 'photo' : 'initials'} {...avatarProps}>
      {source && <AvatarImage src={source} alt={name} />}
      <AvatarFallback className={fallbackClassName}>{getUserInitials(name)}</AvatarFallback>
    </Avatar>
  )
}
