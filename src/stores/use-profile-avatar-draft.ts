'use client'

import { create } from 'zustand'

export interface ProfileAvatarDraft {
  userId: string
  avatarUrl: string | null
}

export const useProfileAvatarDraft = create<ProfileAvatarDraft | null>()(() => null)
