'use client'

import { localAdapter } from '@uploadcn/core'
import { UploadConfigProvider } from '@uploadcn/react'

const defaultUploadAdapter = localAdapter()

export function UploadProvider({ children }: { children: React.ReactNode }) {
  return <UploadConfigProvider adapter={defaultUploadAdapter}>{children}</UploadConfigProvider>
}
