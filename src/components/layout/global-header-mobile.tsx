'use client'

import Link from 'next/link'
import { ChevronRight, Heart, LayoutGrid } from 'lucide-react'
import { HeaderNotificationsPopover } from './header-notifications-popover'
import {
  categoryNavItems,
  MobileNavLink,
  moreNavItems,
  primaryNavLinks,
} from '@/components/layout/header-nav-links'
import { HeaderUserMenu } from '@/components/layout/header-user-menu'
import { Button } from '@/components/ui/button'
import { CollapsibleContent } from '@/components/ui/collapsible'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { User } from '@/types/api/auth'

interface GlobalHeaderAuthActionsProps {
  isHydrated: boolean
  isAuthPending: boolean
  currentUser: User | null | undefined
  pathname: string
  isTransparent: boolean
  transparentIconClass: string
  favoritesOpen: boolean
  onOpenFavorites: () => void
  onOpenAuthDialog: (tab: 'login' | 'register') => void
}

export function GlobalHeaderAuthActions({
  isHydrated,
  isAuthPending,
  currentUser,
  pathname,
  isTransparent,
  transparentIconClass,
  favoritesOpen,
  onOpenFavorites,
  onOpenAuthDialog,
}: GlobalHeaderAuthActionsProps) {
  return (
    <div className='flex shrink-0 items-center justify-end gap-1.5 sm:gap-2'>
      {!isHydrated || (isAuthPending && !currentUser) ? (
        <div className='flex items-center gap-1.5 sm:gap-2' aria-hidden='true'>
          <Skeleton className={cn('h-9 w-28 rounded-lg', isTransparent && 'bg-white/20')} />
        </div>
      ) : currentUser ? (
        <>
          <Button
            variant='ghost'
            size='icon'
            className={cn(isTransparent && transparentIconClass)}
            aria-label='Favorit'
            aria-expanded={favoritesOpen}
            onClick={onOpenFavorites}
          >
            <Heart />
          </Button>

          <HeaderNotificationsPopover
            signedIn={Boolean(currentUser)}
            className={cn('relative', isTransparent && transparentIconClass)}
            onSignIn={() => onOpenAuthDialog('login')}
          />

          <HeaderUserMenu
            user={currentUser}
            pathname={pathname}
            isTransparent={isTransparent}
            transparentIconClass={transparentIconClass}
          />
        </>
      ) : (
        <>
          <Button
            variant='secondary'
            size='sm'
            className={cn(
              isTransparent &&
                'bg-white/15 text-white hover:bg-white/25 hover:text-white focus-visible:ring-white/60'
            )}
            onClick={() => onOpenAuthDialog('login')}
          >
            Masuk
          </Button>
          <Button
            variant='default'
            size='sm'
            className={cn(isTransparent && 'bg-white text-foreground hover:bg-white/90')}
            onClick={() => onOpenAuthDialog('register')}
          >
            Daftar
          </Button>
        </>
      )}
    </div>
  )
}

interface GlobalHeaderMobileDrawerProps {
  containerClassName: string
  pathname: string
  farmerCtaHref: string
  farmerCtaLabel: string
  onClose: () => void
}

export function GlobalHeaderMobileDrawer({
  containerClassName,
  pathname,
  farmerCtaHref,
  farmerCtaLabel,
  onClose,
}: GlobalHeaderMobileDrawerProps) {
  return (
    <CollapsibleContent className='h-(--collapsible-panel-height) overflow-hidden border-b border-border bg-background transition-[height,opacity] duration-200 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-none lg:hidden'>
      <div
        className={cn(
          'mx-auto max-h-[calc(100dvh-10.3125rem)] overflow-y-auto px-4 py-3 sm:px-6',
          containerClassName
        )}
      >
        <nav aria-label='Navigasi Mobile' className='flex flex-col gap-1'>
          <p className='px-3.5 pt-1 pb-1 text-sm font-semibold text-muted-foreground'>Kategori</p>
          {categoryNavItems.map((item) => (
            <MobileNavLink
              key={item.href}
              item={item}
              isActive={pathname === item.href}
              onSelect={onClose}
            />
          ))}
          <MobileNavLink
            item={{ href: '/pasar', label: 'Semua Panen', icon: LayoutGrid }}
            isActive={pathname === '/pasar'}
            onSelect={onClose}
          />

          <Separator className='my-1.5' />
          <p className='px-3.5 pt-1 pb-1 text-sm font-semibold text-muted-foreground'>Jelajah</p>
          {primaryNavLinks.map((item) => (
            <MobileNavLink
              key={item.href}
              item={item}
              isActive={pathname === item.href}
              onSelect={onClose}
            />
          ))}

          <Separator className='my-1.5' />
          <p className='px-3.5 pt-1 pb-1 text-sm font-semibold text-muted-foreground'>Lainnya</p>
          {moreNavItems.map((item) => (
            <MobileNavLink
              key={item.href}
              item={item}
              isActive={pathname === item.href}
              onSelect={onClose}
            />
          ))}

          <Link
            href={farmerCtaHref}
            onClick={onClose}
            className='mt-1 flex min-h-12 items-center justify-between rounded-md border-t border-border px-3.5 py-3 text-base font-medium text-primary transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-sidebar-primary'
          >
            <span>{farmerCtaLabel}</span>
            <ChevronRight
              className='size-4.5 text-primary dark:text-sidebar-primary'
              aria-hidden='true'
            />
          </Link>
        </nav>
      </div>
    </CollapsibleContent>
  )
}
