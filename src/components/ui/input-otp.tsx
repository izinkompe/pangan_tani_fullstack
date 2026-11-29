'use client'

import * as React from 'react'
import { OTPInput, OTPInputContext } from 'input-otp'
import { MinusIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

function InputOTP({
  className,
  containerClassName,
  autoComplete = 'one-time-code',
  inputMode = 'numeric',
  autoCorrect = 'off',
  autoCapitalize = 'none',
  enterKeyHint = 'done',
  spellCheck = false,
  ...props
}: React.ComponentProps<typeof OTPInput> & {
  containerClassName?: string
}) {
  return (
    <OTPInput
      data-slot='input-otp'
      autoComplete={autoComplete}
      inputMode={inputMode}
      autoCorrect={autoCorrect}
      autoCapitalize={autoCapitalize}
      enterKeyHint={enterKeyHint}
      spellCheck={spellCheck}
      containerClassName={cn(
        'cn-input-otp group/input-otp flex items-center gap-2 has-disabled:opacity-50',
        containerClassName
      )}
      className={cn('disabled:cursor-not-allowed', className)}
      {...props}
    />
  )
}

function InputOTPGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='input-otp-group'
      className={cn(
        'flex items-center rounded-lg group-has-aria-invalid/input-otp:ring-3 group-has-aria-invalid/input-otp:ring-destructive/20 dark:group-has-aria-invalid/input-otp:ring-destructive/40',
        className
      )}
      {...props}
    />
  )
}

function InputOTPSlot({
  index,
  className,
  ...props
}: React.ComponentProps<'div'> & {
  index: number
}) {
  const inputOTPContext = React.useContext(OTPInputContext)
  const { char, hasFakeCaret, isActive } = inputOTPContext?.slots[index] ?? {}

  return (
    <div
      data-slot='input-otp-slot'
      data-active={isActive}
      className={cn(
        'relative flex min-h-11 min-w-11 items-center justify-center border-y border-r border-input bg-transparent font-mono text-base font-semibold text-foreground tabular-nums transition-colors outline-none pointer-coarse:min-h-12 pointer-coarse:min-w-12 first:rounded-l-lg first:border-l last:rounded-r-lg group-has-disabled/input-otp:bg-input/50 group-has-aria-invalid/input-otp:border-destructive data-[active=true]:z-10 data-[active=true]:border-ring data-[active=true]:ring-3 data-[active=true]:ring-ring/50 group-has-aria-invalid/input-otp:data-[active=true]:border-destructive group-has-aria-invalid/input-otp:data-[active=true]:ring-destructive/20 dark:bg-input/30 dark:group-has-disabled/input-otp:bg-input/80 dark:group-has-aria-invalid/input-otp:border-destructive/50 dark:group-has-aria-invalid/input-otp:data-[active=true]:ring-destructive/40 forced-colors:data-[active=true]:outline-2 forced-colors:data-[active=true]:outline-offset-1 forced-colors:data-[active=true]:outline-[Highlight]',
        className
      )}
      {...props}
    >
      {char}
      {hasFakeCaret && (
        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 flex items-center justify-center'
        >
          <div className='h-5 w-px animate-caret-blink bg-foreground motion-reduce:animate-none' />
        </div>
      )}
    </div>
  )
}

function InputOTPSeparator({ ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='input-otp-separator'
      className="flex items-center text-muted-foreground [&_svg:not([class*='size-'])]:size-4"
      role='separator'
      {...props}
    >
      <MinusIcon aria-hidden='true' />
    </div>
  )
}

export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator }
