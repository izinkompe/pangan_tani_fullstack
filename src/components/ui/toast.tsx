'use client'

import { Toast } from '@base-ui/react/toast'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export const toastManager = Toast.createToastManager()

type ToastTone = 'default' | 'success' | 'error'

function addToast(title: string, description?: string, type: ToastTone = 'default') {
  return toastManager.add({
    title,
    description,
    type,
  })
}

export const toast = {
  info: (title: string, description?: string) => addToast(title, description, 'default'),
  success: (title: string, description?: string) => addToast(title, description, 'success'),
  error: (title: string, description?: string) => addToast(title, description, 'error'),
}

function ToastList() {
  const { toasts } = Toast.useToastManager()

  return (
    <>
      {toasts.map((item) => {
        const isError = item.type === 'error'
        return (
          <Toast.Root
            key={item.id}
            toast={item}
            data-slot='toast'
            className={cn(
              'pointer-events-auto flex w-full max-w-[calc(100vw-2rem)] items-start gap-3 rounded-xl border p-4 shadow-md transition-all motion-reduce:transition-none sm:max-w-sm',
              isError
                ? 'border-destructive/40 bg-destructive/10 text-destructive'
                : 'border-border bg-card text-card-foreground'
            )}
          >
            <Toast.Content className='flex min-w-0 flex-1 flex-col gap-1'>
              {item.title && (
                <Toast.Title className='text-sm font-semibold text-balance'>
                  {item.title}
                </Toast.Title>
              )}
              {item.description && (
                <Toast.Description className='text-meta text-muted-foreground text-pretty'>
                  {item.description}
                </Toast.Description>
              )}
            </Toast.Content>
            <Toast.Close
              aria-label='Tutup notifikasi'
              className='inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
            >
              <X className='icon-sm' aria-hidden='true' />
            </Toast.Close>
          </Toast.Root>
        )
      })}
    </>
  )
}

export function AppToaster() {
  return (
    <Toast.Provider toastManager={toastManager} timeout={0} limit={4}>
      <Toast.Portal>
        <Toast.Viewport
          role='region'
          aria-label='Notifikasi'
          className='pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-[calc(100vw-2rem)] flex-col gap-2 outline-none sm:max-w-sm'
        >
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  )
}
