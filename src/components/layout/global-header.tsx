'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ChevronDown, ChevronRight, Heart, LayoutGrid, Menu, X } from 'lucide-react'
import { HeaderNotificationsPopover } from './header-notifications-popover'
import { BuyerAuthDialog } from '@/components/auth/buyer-auth-dialog'
import { useFavoritesSidebar } from '@/components/favorites/favorites-sidebar-provider'
import { BrandLogo } from '@/components/shared/brand-logo'
import { HeroSearchCombobox } from '@/components/home/hero-search-combobox'
import {
  buildBuyerSearchHref,
  type BuyerCategoryFilter,
} from '@/components/home/hero-search-params'
import type {
  CommoditySuggestion,
  OfferSuggestion,
} from '@/components/home/hero-search-suggestions'
import {
  categoryNavItems,
  DesktopMenuLink,
  MobileNavLink,
  moreNavItems,
  primaryNavLinks,
} from '@/components/layout/header-nav-links'
import { HeaderUserMenu } from '@/components/layout/header-user-menu'
import { LocationPicker } from '@/components/layout/location-picker'
import { useSelectedLocation } from '@/components/providers/location-provider'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { useCurrentUser } from '@/hooks/api/use-auth'
import { useOffers } from '@/hooks/api/use-offers'
import { useHydrated } from '@/hooks/use-hydrated'
import { cn } from '@/lib/utils'

const HEADER_SHOW_STICKY_Y = 240
const HEADER_HIDE_STICKY_Y = 160
const HEADER_TOP_SNAP_Y = 16
const HEADER_TRANSITION_MS = 300

type StickyHeaderState = 'top' | 'in' | 'out'

export function GlobalHeader({
  containerClassName = 'max-w-none',
}: {
  containerClassName?: string
}) {
  const router = useRouter()
  const headerRef = useRef<HTMLElement>(null)
  const hideTimerRef = useRef<number | null>(null)
  const [headerHeight, setHeaderHeight] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false)
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)
  const [authDialogOpen, setAuthDialogOpen] = useState(false)
  const [authDialogTab, setAuthDialogTab] = useState<'login' | 'register'>('login')
  const [stickyState, setStickyState] = useState<StickyHeaderState>('top')

  function openAuthDialog(tab: 'login' | 'register') {
    setAuthDialogTab(tab)
    setAuthDialogOpen(true)
  }
  const [searchQuery, setSearchQuery] = useState('')
  const { selectedLocation, setSelectedLocation } = useSelectedLocation()
  const { open: favoritesOpen, openFavorites } = useFavoritesSidebar()
  const pathname = usePathname()
  const isHydrated = useHydrated()
  const { data: currentUser, isPending: isAuthPending } = useCurrentUser()
  const { data: offers = [] } = useOffers()

  const isHeroPage = pathname === '/'
  const isCatalogPage =
    pathname === '/pasar' ||
    (pathname.startsWith('/pasar/') &&
      !pathname.startsWith('/pasar/penawaran') &&
      !pathname.startsWith('/pasar/checkout'))
  const isSticky = stickyState !== 'top' || mobileMenuOpen
  const isTransparent = isHeroPage && !isSticky
  const hideMobileSearch = !isSticky && (isHeroPage || isCatalogPage)
  const isCategoryActive = categoryNavItems.some((item) => pathname === item.href)
  const isMoreActive = moreNavItems.some((item) => pathname === item.href)
  const farmerCtaHref =
    isHydrated && currentUser?.role === 'farmer'
      ? '/dashboard'
      : isHydrated && currentUser?.role === 'admin'
        ? '/dashboard/admin'
        : '/daftar-petani'
  const farmerCtaLabel =
    isHydrated && currentUser?.role === 'farmer'
      ? 'Dasbor Petani'
      : isHydrated && currentUser?.role === 'admin'
        ? 'Dasbor Admin'
        : 'Daftar Jadi Petani'

  useEffect(() => {
    function clearHideTimer() {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current)
        hideTimerRef.current = null
      }
    }

    function handleScroll() {
      const y = window.scrollY

      if (y > HEADER_SHOW_STICKY_Y) {
        clearHideTimer()
        setStickyState('in')
        return
      }

      if (y <= HEADER_TOP_SNAP_Y) {
        clearHideTimer()
        setStickyState('top')
        return
      }

      if (y < HEADER_HIDE_STICKY_Y) {
        setStickyState((prev) => {
          if (prev !== 'in') {
            return prev
          }
          clearHideTimer()
          hideTimerRef.current = window.setTimeout(() => {
            hideTimerRef.current = null
            if (window.scrollY < HEADER_HIDE_STICKY_Y) {
              setStickyState('top')
            }
          }, HEADER_TRANSITION_MS)
          return 'out'
        })
      }
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      clearHideTimer()
    }
  }, [])

  useEffect(() => {
    const element = headerRef.current
    if (!element || isSticky) {
      return
    }

    const updateHeight = () => {
      setHeaderHeight(element.getBoundingClientRect().height)
    }

    updateHeight()
    const observer = new ResizeObserver(updateHeight)
    observer.observe(element)
    return () => observer.disconnect()
  }, [isSticky])

  useEffect(() => {
    const root = document.documentElement
    const isHeaderVisible = stickyState === 'in' || mobileMenuOpen
    const offset = isHeaderVisible && headerHeight > 0 ? `${headerHeight}px` : '0px'

    root.style.setProperty('--header-offset', offset)
  }, [headerHeight, mobileMenuOpen, stickyState])

  function navigateSearch(nextQuery: string, nextCategory: BuyerCategoryFilter = 'semua') {
    const href = buildBuyerSearchHref({
      mode: 'katalog',
      query: nextQuery,
      category: nextCategory,
      radiusKm: '10',
      minStockKg: 'semua',
      deadlineWindow: 'semua',
      pickupDate: null,
      location: selectedLocation,
    })
    router.push(href)
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigateSearch(searchQuery)
  }

  function handleSelectCommodity(commodity: CommoditySuggestion) {
    setSearchQuery(commodity.label)
    navigateSearch(commodity.label, commodity.categorySlug)
  }

  function handleSelectOffer(offer: OfferSuggestion) {
    router.push(offer.href)
  }

  const transparentIconClass =
    'text-white hover:bg-white/15 hover:text-white focus-visible:ring-white/60'
  const containerClass = cn('mx-auto px-4 sm:px-6 lg:px-8', containerClassName)

  return (
    <>
      {!isHeroPage && isSticky && headerHeight > 0 && (
        <div aria-hidden='true' style={{ height: headerHeight }} />
      )}
      <header
        ref={headerRef}
        className={cn(
          'z-40 w-full',
          isSticky
            ? cn(
                'fixed inset-x-0 top-0 bg-background text-foreground shadow-sm',
                stickyState === 'in' &&
                  'animate-in fade-in slide-in-from-top-full duration-300 ease-out motion-reduce:animate-none',
                !mobileMenuOpen &&
                  stickyState === 'out' &&
                  'pointer-events-none animate-out fade-out slide-out-to-top-full duration-300 ease-in fill-mode-forwards motion-reduce:animate-none'
              )
            : isHeroPage
              ? 'absolute inset-x-0 top-0 bg-transparent text-white'
              : 'relative bg-background text-foreground shadow-xs'
        )}
      >
        <div
          className={cn(
            'transition-colors duration-200',
            isTransparent ? 'bg-transparent text-white' : 'bg-secondary text-secondary-foreground'
          )}
        >
          <div
            className={cn(
              containerClass,
              'flex min-h-10 items-center justify-between gap-2 py-1 lg:min-h-11 lg:gap-4'
            )}
          >
            <div className='min-w-0'>
              <LocationPicker
                selected={selectedLocation}
                onSelect={setSelectedLocation}
                variant={isTransparent ? 'overlay' : 'banner'}
              />
            </div>

            <Link
              href={farmerCtaHref}
              className={cn(
                'inline-flex min-h-9 shrink-0 items-center rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 sm:px-2.5 sm:py-1.5 sm:text-sm',
                isTransparent
                  ? 'text-white/95 hover:text-white focus-visible:ring-white/60'
                  : 'text-secondary-foreground/90 hover:text-secondary-foreground focus-visible:ring-ring'
              )}
            >
              {farmerCtaLabel}
            </Link>
          </div>
        </div>

        <Collapsible
          open={mobileMenuOpen}
          onOpenChange={(nextOpen) => {
            if (nextOpen && stickyState === 'out') {
              setStickyState('in')
            }
            setMobileMenuOpen(nextOpen)
          }}
        >
          <div
            className={cn(
              'border-b transition-colors duration-200',
              isTransparent ? 'border-transparent' : 'border-border'
            )}
          >
            <div
              className={cn(
                containerClass,
                'flex min-h-16 items-center justify-between gap-3 py-2.5 sm:gap-4 lg:gap-5'
              )}
            >
              <div className='flex min-w-0 flex-1 items-center gap-2 lg:gap-5'>
                <div className='flex items-center lg:hidden'>
                  <CollapsibleTrigger
                    render={
                      <Button
                        variant='ghost'
                        size='icon'
                        className={cn(isTransparent && transparentIconClass)}
                        aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                      />
                    }
                  >
                    {mobileMenuOpen ? <X /> : <Menu />}
                  </CollapsibleTrigger>
                </div>

                <BrandLogo
                  variant={isTransparent ? 'transparent' : 'default'}
                  wordmarkClassName='hidden sm:inline'
                />

                <form
                  onSubmit={handleSearchSubmit}
                  role='search'
                  aria-label='Pencarian panen surplus'
                  className='hidden min-w-0 flex-1 max-w-sm xl:max-w-md lg:block'
                >
                  <HeroSearchCombobox
                    query={searchQuery}
                    onQueryChange={setSearchQuery}
                    offers={offers}
                    onSubmitQuery={(nextQuery) => navigateSearch(nextQuery)}
                    onSelectCommodity={handleSelectCommodity}
                    onSelectOffer={handleSelectOffer}
                    className='w-full text-foreground'
                    pill
                  />
                </form>

                <nav
                  aria-label='Navigasi Utama'
                  className='hidden shrink-0 items-center gap-1 xl:gap-2 lg:flex'
                >
                  <Popover open={categoryMenuOpen} onOpenChange={setCategoryMenuOpen}>
                    <PopoverTrigger
                      render={
                        <Button
                          type='button'
                          variant='ghost'
                          className={cn(
                            'h-auto min-h-9 gap-1 rounded-md px-2.5 py-1.5 text-sm font-semibold whitespace-nowrap hover:bg-transparent',
                            isTransparent
                              ? 'text-white/95 hover:text-white aria-expanded:text-white focus-visible:ring-white/60'
                              : isCategoryActive
                                ? 'text-foreground'
                                : 'text-foreground/85 hover:text-foreground aria-expanded:text-foreground'
                          )}
                        />
                      }
                    >
                      <span>Kategori</span>
                      <ChevronDown
                        className={cn(
                          'size-4 shrink-0 transition-transform duration-150',
                          categoryMenuOpen && 'rotate-180'
                        )}
                        aria-hidden='true'
                      />
                    </PopoverTrigger>
                    <PopoverContent
                      align='start'
                      sideOffset={8}
                      positionMethod='fixed'
                      className='w-64 gap-0.5 p-1.5'
                    >
                      {categoryNavItems.map((item) => (
                        <DesktopMenuLink
                          key={item.href}
                          item={item}
                          isActive={pathname === item.href}
                          onSelect={() => setCategoryMenuOpen(false)}
                        />
                      ))}
                      <Separator className='my-1' />
                      <DesktopMenuLink
                        item={{ href: '/pasar', label: 'Semua Panen', icon: LayoutGrid }}
                        isActive={pathname === '/pasar'}
                        onSelect={() => setCategoryMenuOpen(false)}
                      />
                    </PopoverContent>
                  </Popover>

                  {primaryNavLinks.map((item) => {
                    const isActive = pathname === item.href
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          'inline-flex min-h-9 items-center rounded-md px-2.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2',
                          isTransparent
                            ? 'text-white/95 hover:text-white focus-visible:ring-white/60'
                            : isActive
                              ? 'text-foreground focus-visible:ring-ring'
                              : 'text-foreground/85 hover:text-foreground focus-visible:ring-ring'
                        )}
                      >
                        {item.label}
                      </Link>
                    )
                  })}

                  <Popover open={moreMenuOpen} onOpenChange={setMoreMenuOpen}>
                    <PopoverTrigger
                      render={
                        <Button
                          type='button'
                          variant='ghost'
                          className={cn(
                            'h-auto min-h-9 gap-1 rounded-md px-2.5 py-1.5 text-sm font-semibold whitespace-nowrap hover:bg-transparent',
                            isTransparent
                              ? 'text-white/95 hover:text-white aria-expanded:text-white focus-visible:ring-white/60'
                              : isMoreActive
                                ? 'text-foreground'
                                : 'text-foreground/85 hover:text-foreground aria-expanded:text-foreground'
                          )}
                        />
                      }
                    >
                      <span>Lainnya</span>
                      <ChevronDown
                        className={cn(
                          'size-4 shrink-0 transition-transform duration-150',
                          moreMenuOpen && 'rotate-180'
                        )}
                        aria-hidden='true'
                      />
                    </PopoverTrigger>
                    <PopoverContent
                      align='start'
                      sideOffset={8}
                      positionMethod='fixed'
                      className='w-60 gap-0.5 p-1.5'
                    >
                      {moreNavItems.map((item) => (
                        <DesktopMenuLink
                          key={item.href}
                          item={item}
                          isActive={pathname === item.href}
                          onSelect={() => setMoreMenuOpen(false)}
                        />
                      ))}
                    </PopoverContent>
                  </Popover>
                </nav>
              </div>

              <div className='flex shrink-0 items-center justify-end gap-1.5 sm:gap-2'>
                {!isHydrated || (isAuthPending && !currentUser) ? (
                  <div className='flex items-center gap-1.5 sm:gap-2' aria-hidden='true'>
                    <Skeleton
                      className={cn('h-9 w-28 rounded-lg', isTransparent && 'bg-white/20')}
                    />
                  </div>
                ) : currentUser ? (
                  <>
                    <Button
                      variant='ghost'
                      size='icon'
                      className={cn(isTransparent && transparentIconClass)}
                      aria-label='Favorit'
                      aria-expanded={favoritesOpen}
                      onClick={openFavorites}
                    >
                      <Heart />
                    </Button>

                    <HeaderNotificationsPopover
                      signedIn={Boolean(currentUser)}
                      className={cn('relative', isTransparent && transparentIconClass)}
                      onSignIn={() => openAuthDialog('login')}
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
                      onClick={() => openAuthDialog('login')}
                    >
                      Masuk
                    </Button>
                    <Button
                      variant='default'
                      size='sm'
                      className={cn(isTransparent && 'bg-white text-foreground hover:bg-white/90')}
                      onClick={() => openAuthDialog('register')}
                    >
                      Daftar
                    </Button>
                  </>
                )}
              </div>
            </div>

            {!hideMobileSearch && (
              <div className={cn(containerClass, 'pb-3 lg:hidden')}>
                <form
                  onSubmit={handleSearchSubmit}
                  role='search'
                  aria-label='Pencarian panen surplus mobile'
                >
                  <HeroSearchCombobox
                    query={searchQuery}
                    onQueryChange={setSearchQuery}
                    offers={offers}
                    onSubmitQuery={(nextQuery) => navigateSearch(nextQuery)}
                    onSelectCommodity={handleSelectCommodity}
                    onSelectOffer={handleSelectOffer}
                    className='w-full text-foreground'
                  />
                </form>
              </div>
            )}
          </div>

          <CollapsibleContent className='h-(--collapsible-panel-height) overflow-hidden border-b border-border bg-background transition-[height,opacity] duration-200 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0 motion-reduce:transition-none lg:hidden'>
            <div
              className={cn(
                'mx-auto max-h-[calc(100dvh-10.3125rem)] overflow-y-auto px-4 py-3 sm:px-6',
                containerClassName
              )}
            >
              <nav aria-label='Navigasi Mobile' className='flex flex-col gap-1'>
                <p className='px-3.5 pt-1 pb-1 text-sm font-semibold text-muted-foreground'>
                  Kategori
                </p>
                {categoryNavItems.map((item) => (
                  <MobileNavLink
                    key={item.href}
                    item={item}
                    isActive={pathname === item.href}
                    onSelect={() => setMobileMenuOpen(false)}
                  />
                ))}
                <MobileNavLink
                  item={{ href: '/pasar', label: 'Semua Panen', icon: LayoutGrid }}
                  isActive={pathname === '/pasar'}
                  onSelect={() => setMobileMenuOpen(false)}
                />

                <Separator className='my-1.5' />
                <p className='px-3.5 pt-1 pb-1 text-sm font-semibold text-muted-foreground'>
                  Jelajah
                </p>
                {primaryNavLinks.map((item) => (
                  <MobileNavLink
                    key={item.href}
                    item={item}
                    isActive={pathname === item.href}
                    onSelect={() => setMobileMenuOpen(false)}
                  />
                ))}

                <Separator className='my-1.5' />
                <p className='px-3.5 pt-1 pb-1 text-sm font-semibold text-muted-foreground'>
                  Lainnya
                </p>
                {moreNavItems.map((item) => (
                  <MobileNavLink
                    key={item.href}
                    item={item}
                    isActive={pathname === item.href}
                    onSelect={() => setMobileMenuOpen(false)}
                  />
                ))}

                <Link
                  href={farmerCtaHref}
                  onClick={() => setMobileMenuOpen(false)}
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
        </Collapsible>

        <BuyerAuthDialog
          open={authDialogOpen}
          onOpenChange={setAuthDialogOpen}
          defaultTab={authDialogTab}
        />
      </header>
    </>
  )
}
