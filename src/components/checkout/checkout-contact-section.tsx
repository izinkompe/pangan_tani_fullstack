'use client'

import { useState } from 'react'
import { CheckoutContactCard } from './checkout-contact-card'
import { validateCheckoutContact } from '@/lib/data/checkout-helpers'

interface CheckoutContactSectionProps {
  initialContactName: string
  initialContactPhone: string
  submitAttempted: boolean
  contactNameRef: React.RefObject<HTMLInputElement | null>
  contactPhoneRef: React.RefObject<HTMLInputElement | null>
  onContactNameChange: (value: string) => void
  onContactPhoneChange: (value: string) => void
}

export function CheckoutContactSection({
  initialContactName,
  initialContactPhone,
  submitAttempted,
  contactNameRef,
  contactPhoneRef,
  onContactNameChange,
  onContactPhoneChange,
}: CheckoutContactSectionProps) {
  const [nameTouched, setNameTouched] = useState(false)
  const [phoneTouched, setPhoneTouched] = useState(false)

  const contactErrors = validateCheckoutContact({
    contactName: initialContactName,
    contactPhone: initialContactPhone,
  })
  const showNameError = (nameTouched || submitAttempted) && Boolean(contactErrors.contactName)
  const showPhoneError = (phoneTouched || submitAttempted) && Boolean(contactErrors.contactPhone)

  return (
    <CheckoutContactCard
      contactName={initialContactName}
      contactPhone={initialContactPhone}
      contactNameRef={contactNameRef}
      contactPhoneRef={contactPhoneRef}
      contactErrors={contactErrors}
      showNameError={showNameError}
      showPhoneError={showPhoneError}
      onNameBlur={() => setNameTouched(true)}
      onPhoneBlur={() => setPhoneTouched(true)}
      onNameChange={(value) => {
        setNameTouched(true)
        onContactNameChange(value)
      }}
      onPhoneChange={(value) => {
        setPhoneTouched(true)
        onContactPhoneChange(value)
      }}
    />
  )
}
