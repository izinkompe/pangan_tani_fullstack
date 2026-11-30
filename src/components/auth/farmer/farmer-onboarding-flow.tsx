'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FarmerAuthShell } from '@/components/auth/farmer/farmer-auth-shell'
import {
  ONBOARDING_TOTAL_STEPS,
  collectZodErrors,
  onboardingStepLabels,
} from '@/components/auth/farmer/farmer-form-helpers'
import {
  FarmerAdminBlockedCard,
  FarmerAlreadyRegisteredCard,
  FarmerOnboardingNotices,
} from '@/components/auth/farmer/farmer-onboarding-status-cards'
import { StepAccountInfo, type FarmerAccountMode } from '@/components/auth/farmer/step-account-info'
import { StepBankAccount } from '@/components/auth/farmer/step-bank-account'
import { StepCommodities } from '@/components/auth/farmer/step-commodities'
import { StepFarmLocation } from '@/components/auth/farmer/step-farm-location'
import { StepFarmProfile } from '@/components/auth/farmer/step-farm-profile'
import {
  StepVerification,
  type StepVerificationState,
} from '@/components/auth/farmer/step-verification'
import { StepWelcome } from '@/components/auth/farmer/step-welcome'
import {
  buildFarmerRegisterPayload,
  useFarmerOnboardingState,
} from '@/components/auth/farmer/use-farmer-onboarding-draft'
import {
  useCurrentUser,
  useRegisterFarmer,
  useRegisterFarmerAccount,
  useUpdateProfile,
} from '@/hooks/api/use-auth'
import { ApiError } from '@/lib/api/errors'
import { buildVerifyEmailHref, isUserEmailUnverified } from '@/lib/auth/email-verification'
import { setSessionRoleCookies } from '@/lib/auth/session-cookies'
import {
  FarmerStep1Schema,
  FarmerStep2Schema,
  FarmerStep3Schema,
  FarmerStep4Schema,
  FarmerStep5Schema,
  FarmerStep6Schema,
  LoginRequestSchema,
  type FarmerStep1Values,
  type FarmerStep2Values,
  type FarmerStep3Values,
  type FarmerStep4Values,
  type FarmerStep5Values,
} from '@/types/api/auth'

export function FarmerOnboardingFlow({
  resumeNotice = false,
  upgradeNotice = false,
}: {
  resumeNotice?: boolean
  upgradeNotice?: boolean
}) {
  const router = useRouter()
  const { data: currentUser } = useCurrentUser()
  const [accountMode, setAccountMode] = useState<FarmerAccountMode>('register')
  const [completed, setCompleted] = useState(false)

  const {
    activeStep,
    activeHighestCompletedStep,
    draftLoaded,
    step1,
    step2,
    step3,
    step4,
    step6,
    effectiveStep3,
    effectiveStep5,
    setStep1,
    setStep2,
    setStep3,
    setStep4,
    setStep5,
    setStep6,
    setCurrentStep,
    setHighestCompletedStep,
    setReturnedToStep1,
    updateDraft,
    resetDraft,
  } = useFarmerOnboardingState(currentUser, completed)

  const [step1Errors, setStep1Errors] = useState<Partial<Record<keyof FarmerStep1Values, string>>>(
    {}
  )
  const [step2Errors, setStep2Errors] = useState<Partial<Record<keyof FarmerStep2Values, string>>>(
    {}
  )
  const [step3Errors, setStep3Errors] = useState<Partial<Record<keyof FarmerStep3Values, string>>>(
    {}
  )
  const [step4Errors, setStep4Errors] = useState<Partial<Record<keyof FarmerStep4Values, string>>>(
    {}
  )
  const [step5Errors, setStep5Errors] = useState<Partial<Record<keyof FarmerStep5Values, string>>>(
    {}
  )
  const [step6Errors, setStep6Errors] = useState<
    Partial<Record<keyof StepVerificationState, string>>
  >({})

  const registerAccountMutation = useRegisterFarmerAccount()
  const registerMutation = useRegisterFarmer()
  const updateProfileMutation = useUpdateProfile()

  useEffect(() => {
    if (!draftLoaded || completed || !currentUser) return
    if (isUserEmailUnverified(currentUser)) {
      router.replace(
        buildVerifyEmailHref({ email: currentUser.email, next: '/daftar-petani?lanjut=1' })
      )
      return
    }
    if (currentUser.role === 'farmer' && currentUser.onboardingCompleted !== false) {
      void setSessionRoleCookies('farmer')
    }
  }, [completed, currentUser, draftLoaded, router])

  function advanceToStep(nextStep: number, completedStep: number) {
    const nextHighest = Math.max(activeHighestCompletedStep, completedStep)
    setReturnedToStep1(false)
    setHighestCompletedStep(nextHighest)
    setCurrentStep(Math.min(nextStep, nextHighest + 1, ONBOARDING_TOTAL_STEPS))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleStep1Next() {
    if (currentUser) {
      const parsed = FarmerStep3Schema.pick({ name: true, email: true, phone: true }).safeParse(
        effectiveStep3
      )
      if (!parsed.success) {
        setStep3Errors(collectZodErrors(parsed.error.issues))
        return
      }
      setStep3Errors({})
      if (!effectiveStep5.accountHolderName.trim()) {
        setStep5((prev) => ({ ...prev, accountHolderName: effectiveStep3.name.trim() }))
      }
      await updateProfileMutation
        .mutateAsync({
          name: effectiveStep3.name.trim(),
          phone: effectiveStep3.phone.trim(),
        })
        .catch(() => undefined)
      advanceToStep(2, 1)
      return
    }

    if (accountMode === 'existing') {
      const parsed = LoginRequestSchema.safeParse({
        email: step3.email,
        password: step3.password,
      })
      if (!parsed.success) {
        setStep3Errors(collectZodErrors(parsed.error.issues))
        return
      }
      setStep3Errors({})
      try {
        const result = await registerAccountMutation.mutateAsync({
          email: parsed.data.email,
          password: parsed.data.password,
          mode: 'existing',
        })
        if (result.requiresEmailVerification || isUserEmailUnverified(result.user)) {
          const targetEmail = result.requiresEmailVerification ? result.email : result.user.email
          updateDraft({ step: 1, highestCompletedStep: 0, email: targetEmail })
          router.push(buildVerifyEmailHref({ email: targetEmail, next: '/daftar-petani?lanjut=1' }))
          return
        }
        if (result.user.role === 'farmer' && result.user.onboardingCompleted !== false) {
          resetDraft()
          router.push('/dashboard')
          router.refresh()
          return
        }
        setStep3((prev) => ({
          ...prev,
          name: result.user.name,
          email: result.user.email,
          phone: result.user.phone,
        }))
        if (!effectiveStep5.accountHolderName.trim()) {
          setStep5((prev) => ({ ...prev, accountHolderName: result.user.name }))
        }
        if (result.user.phone.trim().length >= 10) {
          advanceToStep(2, 1)
        }
      } catch {
        return
      }
      return
    }

    const parsed = FarmerStep3Schema.safeParse(effectiveStep3)
    if (!parsed.success) {
      setStep3Errors(collectZodErrors(parsed.error.issues))
      return
    }
    setStep3Errors({})
    if (!effectiveStep5.accountHolderName.trim()) {
      setStep5((prev) => ({ ...prev, accountHolderName: effectiveStep3.name.trim() }))
    }

    try {
      const result = await registerAccountMutation.mutateAsync({
        name: effectiveStep3.name.trim(),
        email: effectiveStep3.email.trim(),
        password: effectiveStep3.password,
        mode: 'register',
      })

      if (result.requiresEmailVerification || isUserEmailUnverified(result.user)) {
        const targetEmail = result.requiresEmailVerification
          ? result.email
          : effectiveStep3.email.trim()
        updateDraft({
          step: 2,
          highestCompletedStep: 1,
          name: effectiveStep3.name.trim(),
          email: targetEmail,
          phone: effectiveStep3.phone.trim(),
        })
        router.push(buildVerifyEmailHref({ email: targetEmail, next: '/daftar-petani?lanjut=1' }))
        return
      }

      if (result.user.role === 'farmer' && result.user.onboardingCompleted !== false) {
        resetDraft()
        router.push('/dashboard')
        router.refresh()
        return
      }
    } catch {
      return
    }

    advanceToStep(2, 1)
  }

  function handleStep2Next() {
    const parsed = FarmerStep1Schema.safeParse(step1)
    if (!parsed.success) {
      setStep1Errors(collectZodErrors(parsed.error.issues))
      return
    }
    setStep1Errors({})
    advanceToStep(3, 2)
  }

  function handleStep3Next() {
    const parsed = FarmerStep2Schema.safeParse(step2)
    if (!parsed.success) {
      setStep2Errors(collectZodErrors(parsed.error.issues))
      return
    }
    setStep2Errors({})
    advanceToStep(4, 3)
  }

  function handleStep4Next() {
    const parsed = FarmerStep4Schema.safeParse(step4)
    if (!parsed.success) {
      setStep4Errors(collectZodErrors(parsed.error.issues))
      return
    }
    setStep4Errors({})
    advanceToStep(5, 4)
  }

  function handleStep5Next() {
    const parsed = FarmerStep5Schema.safeParse(effectiveStep5)
    if (!parsed.success) {
      setStep5Errors(collectZodErrors(parsed.error.issues))
      return
    }
    setStep5Errors({})
    advanceToStep(6, 5)
  }

  async function handleFinalSubmit() {
    const phoneCheck = FarmerStep3Schema.pick({ name: true, email: true, phone: true }).safeParse(
      effectiveStep3
    )
    if (!phoneCheck.success) {
      setStep3Errors(collectZodErrors(phoneCheck.error.issues))
      setReturnedToStep1(true)
      setCurrentStep(1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    const parsed = FarmerStep6Schema.safeParse(step6)
    if (!parsed.success) {
      setStep6Errors(collectZodErrors(parsed.error.issues))
      return
    }
    setStep6Errors({})

    try {
      await registerMutation.mutateAsync(
        buildFarmerRegisterPayload({
          step1,
          step2,
          effectiveStep3,
          step4,
          effectiveStep5,
          step6: parsed.data,
          hasExistingSession: Boolean(currentUser),
        })
      )
    } catch {
      return
    }

    resetDraft()
    setCompleted(true)
    router.refresh()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (completed) {
    return (
      <FarmerAuthShell width='narrow'>
        <StepWelcome farmerName={effectiveStep3.name.trim()} farmName={step1.farmName.trim()} />
      </FarmerAuthShell>
    )
  }

  if (currentUser?.role === 'farmer' && currentUser.onboardingCompleted !== false) {
    return <FarmerAlreadyRegisteredCard email={currentUser.email} />
  }

  if (currentUser?.role === 'admin') {
    return <FarmerAdminBlockedCard />
  }

  const registerAccountError = registerAccountMutation.isError
    ? registerAccountMutation.error
    : undefined
  const registerAccountErrorCode =
    registerAccountError instanceof ApiError ? registerAccountError.code : undefined

  return (
    <FarmerAuthShell
      step={activeStep}
      totalSteps={ONBOARDING_TOTAL_STEPS}
      stepLabel={onboardingStepLabels[activeStep]}
      width={activeStep === 2 || activeStep === 3 ? 'wide' : 'narrow'}
    >
      <FarmerOnboardingNotices
        resumeNotice={resumeNotice}
        upgradeNotice={upgradeNotice || currentUser?.role === 'buyer'}
        buyerEmail={currentUser?.role === 'buyer' ? currentUser.email : undefined}
      />

      {activeStep === 1 && (
        <StepAccountInfo
          accountMode={accountMode}
          onAccountModeChange={(nextMode) => {
            setAccountMode(nextMode)
            setStep3Errors({})
            registerAccountMutation.reset()
          }}
          values={effectiveStep3}
          errors={step3Errors}
          hasExistingSession={Boolean(currentUser)}
          submitError={registerAccountError?.message}
          submitErrorCode={registerAccountErrorCode}
          isSubmitting={registerAccountMutation.isPending || updateProfileMutation.isPending}
          onChange={(next) => {
            setStep3((prev) => ({ ...prev, ...next }))
            setStep3Errors({})
          }}
          onNext={() => {
            void handleStep1Next()
          }}
        />
      )}

      {activeStep === 2 && (
        <StepFarmProfile
          values={step1}
          errors={step1Errors}
          onChange={(next) => {
            setStep1((prev) => ({ ...prev, ...next }))
            setStep1Errors({})
          }}
          onBack={() => {
            setReturnedToStep1(true)
            setCurrentStep(1)
          }}
          onNext={handleStep2Next}
        />
      )}

      {activeStep === 3 && (
        <StepCommodities
          values={step2}
          errors={step2Errors}
          onChange={(next) => {
            setStep2((prev) => ({ ...prev, ...next }))
            setStep2Errors({})
          }}
          onBack={() => setCurrentStep(2)}
          onNext={handleStep3Next}
        />
      )}

      {activeStep === 4 && (
        <StepFarmLocation
          values={step4}
          errors={step4Errors}
          onChange={(next) => {
            setStep4((prev) => ({ ...prev, ...next }))
            setStep4Errors({})
          }}
          onBack={() => setCurrentStep(3)}
          onNext={handleStep4Next}
        />
      )}

      {activeStep === 5 && (
        <StepBankAccount
          values={effectiveStep5}
          errors={step5Errors}
          onChange={(next) => {
            setStep5((prev) => ({ ...prev, ...next }))
            setStep5Errors({})
          }}
          onBack={() => setCurrentStep(4)}
          onNext={handleStep5Next}
        />
      )}

      {activeStep === 6 && (
        <StepVerification
          values={step6}
          errors={step6Errors}
          submitError={registerMutation.isError ? registerMutation.error.message : undefined}
          isSubmitting={registerMutation.isPending}
          summary={{
            farmName: step1.farmName,
            name: effectiveStep3.name,
            areaName: step4.areaName,
            bankName: effectiveStep5.bankName,
            accountNumber: effectiveStep5.accountNumber,
          }}
          onChange={(next) => {
            setStep6((prev) => ({ ...prev, ...next }))
            setStep6Errors({})
          }}
          onBack={() => setCurrentStep(5)}
          onSubmit={() => {
            void handleFinalSubmit()
          }}
        />
      )}

      <div className='mx-auto flex w-full max-w-md flex-col gap-4 pt-4'>
        <p className='text-center text-base text-muted-foreground'>
          Sudah pernah mendaftar sebagai petani?{' '}
          <Link
            href='/masuk-petani'
            className='inline-flex min-h-10 items-center rounded-sm px-1 font-medium text-primary underline underline-offset-4 transition-opacity pointer-coarse:min-h-11 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
          >
            Masuk di sini
          </Link>
        </p>
      </div>
    </FarmerAuthShell>
  )
}
