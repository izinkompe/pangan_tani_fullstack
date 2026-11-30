'use client'

import { useEffect, useState } from 'react'
import {
  ONBOARDING_TOTAL_STEPS,
  defaultOnboardingStep1,
  defaultOnboardingStep2,
  defaultOnboardingStep3,
  defaultOnboardingStep4,
  defaultOnboardingStep5,
  normalizeBankName,
} from '@/components/auth/farmer/farmer-form-helpers'
import type { StepVerificationState } from '@/components/auth/farmer/step-verification'
import { useFarmerOnboardingStore } from '@/stores/use-farmer-onboarding-store'
import type {
  FarmerRegisterRequest,
  FarmerStep1Values,
  FarmerStep2Values,
  FarmerStep3Values,
  FarmerStep4Values,
  FarmerStep5Values,
  FarmerStep6Values,
  User,
} from '@/types/api/auth'

export const defaultStep6: StepVerificationState = {
  idCardNumber: '',
  identityDocument: null,
  farmDocument: null,
  agreedToTerms: false,
}

export function useFarmerOnboardingState(currentUser: User | null | undefined, completed: boolean) {
  const [currentStep, setCurrentStep] = useState(1)
  const [highestCompletedStep, setHighestCompletedStep] = useState(0)
  const [returnedToStep1, setReturnedToStep1] = useState(false)
  const [draftLoaded, setDraftLoaded] = useState(false)

  const [step1, setStep1] = useState<FarmerStep1Values>(defaultOnboardingStep1)
  const [step2, setStep2] = useState<FarmerStep2Values>(defaultOnboardingStep2)
  const [step3, setStep3] = useState<FarmerStep3Values>(defaultOnboardingStep3)
  const [step4, setStep4] = useState<FarmerStep4Values>(defaultOnboardingStep4)
  const [step5, setStep5] = useState<FarmerStep5Values>(defaultOnboardingStep5)
  const [step6, setStep6] = useState<StepVerificationState>(defaultStep6)

  const updateDraft = useFarmerOnboardingStore((state) => state.updateDraft)
  const resetDraft = useFarmerOnboardingStore((state) => state.resetDraft)

  useEffect(() => {
    const applyDraft = () => {
      const persisted = useFarmerOnboardingStore.getState().draft
      setStep1((prev) => ({
        ...prev,
        farmerType: persisted.farmerType ?? prev.farmerType,
        farmName: persisted.farmName ?? prev.farmName,
      }))
      setStep2((prev) => ({
        ...prev,
        primaryCommodities: persisted.primaryCommodities ?? prev.primaryCommodities,
        customCommodity: persisted.customCommodity ?? prev.customCommodity,
      }))
      setStep3((prev) => ({
        ...prev,
        name: persisted.name ?? prev.name,
        email: persisted.email ?? prev.email,
        phone: persisted.phone ?? prev.phone,
      }))
      setStep4((prev) => ({
        ...prev,
        provinceId: persisted.provinceId ?? prev.provinceId,
        areaName: persisted.areaName ?? prev.areaName,
        fullAddress: persisted.fullAddress ?? prev.fullAddress,
        latitude: persisted.latitude ?? prev.latitude,
        longitude: persisted.longitude ?? prev.longitude,
        pickupNotes: persisted.pickupNotes ?? prev.pickupNotes,
      }))
      setStep5((prev) => ({
        ...prev,
        bankName: persisted.bankName ?? prev.bankName,
        accountHolderName: persisted.accountHolderName ?? prev.accountHolderName,
      }))
      const safeHighest = Math.max(0, Math.min(persisted.highestCompletedStep ?? 0, 5))
      setHighestCompletedStep(safeHighest)
      const requestedStep = typeof persisted.step === 'number' ? persisted.step : safeHighest + 1
      setCurrentStep(Math.max(1, Math.min(requestedStep, safeHighest + 1, ONBOARDING_TOTAL_STEPS)))
      setDraftLoaded(true)
    }

    if (useFarmerOnboardingStore.persist.hasHydrated()) {
      applyDraft()
      return
    }
    const unsub = useFarmerOnboardingStore.persist.onFinishHydration(() => {
      applyDraft()
    })
    return () => {
      unsub()
    }
  }, [])

  const canAutoAdvanceBuyer = Boolean(
    currentUser?.role === 'buyer' &&
    currentUser.phone.trim().length >= 10 &&
    highestCompletedStep === 0 &&
    currentStep === 1 &&
    !returnedToStep1
  )
  const activeStep = canAutoAdvanceBuyer ? 2 : currentStep
  const activeHighestCompletedStep = canAutoAdvanceBuyer
    ? Math.max(highestCompletedStep, 1)
    : highestCompletedStep

  const effectiveStep3: FarmerStep3Values = currentUser
    ? {
        ...step3,
        name: step3.name.trim() ? step3.name : currentUser.name,
        email: currentUser.email,
        phone: step3.phone.trim() ? step3.phone : currentUser.phone,
      }
    : step3

  const effectiveStep5: FarmerStep5Values =
    currentUser && !step5.accountHolderName.trim()
      ? { ...step5, accountHolderName: effectiveStep3.name || currentUser.name }
      : step5

  useEffect(() => {
    if (!draftLoaded || completed) return
    updateDraft({
      step: activeStep,
      highestCompletedStep: activeHighestCompletedStep,
      farmerType: step1.farmerType,
      farmName: step1.farmName,
      primaryCommodities: step2.primaryCommodities,
      customCommodity: step2.customCommodity,
      name: effectiveStep3.name,
      email: effectiveStep3.email,
      phone: effectiveStep3.phone,
      provinceId: step4.provinceId,
      areaName: step4.areaName,
      fullAddress: step4.fullAddress,
      latitude: step4.latitude,
      longitude: step4.longitude,
      pickupNotes: step4.pickupNotes,
      bankName: effectiveStep5.bankName,
      accountHolderName: effectiveStep5.accountHolderName,
    })
  }, [
    activeHighestCompletedStep,
    activeStep,
    completed,
    draftLoaded,
    effectiveStep3.email,
    effectiveStep3.name,
    effectiveStep3.phone,
    effectiveStep5.accountHolderName,
    effectiveStep5.bankName,
    step1,
    step2,
    step4,
    updateDraft,
  ])

  return {
    activeStep,
    activeHighestCompletedStep,
    draftLoaded,
    step1,
    step2,
    step3,
    step4,
    step5,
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
  }
}

export function buildFarmerRegisterPayload(params: {
  step1: FarmerStep1Values
  step2: FarmerStep2Values
  effectiveStep3: FarmerStep3Values
  step4: FarmerStep4Values
  effectiveStep5: FarmerStep5Values
  step6: FarmerStep6Values
  hasExistingSession: boolean
}): FarmerRegisterRequest {
  const { step1, step2, effectiveStep3, step4, effectiveStep5, step6, hasExistingSession } = params
  return {
    farmerType: step1.farmerType,
    farmName: step1.farmName.trim(),
    primaryCommodities: step2.primaryCommodities,
    customCommodity: step2.primaryCommodities.includes('lainnya')
      ? step2.customCommodity?.trim()
      : undefined,
    name: effectiveStep3.name.trim(),
    email: effectiveStep3.email.trim(),
    phone: effectiveStep3.phone.trim(),
    password: hasExistingSession ? undefined : effectiveStep3.password || undefined,
    provinceId: step4.provinceId,
    areaName: step4.areaName.trim(),
    fullAddress: step4.fullAddress.trim(),
    latitude: step4.latitude,
    longitude: step4.longitude,
    pickupNotes: step4.pickupNotes.trim(),
    bankAccount: {
      bankName: normalizeBankName(effectiveStep5.bankName),
      accountNumber: effectiveStep5.accountNumber.trim(),
      accountHolderName: effectiveStep5.accountHolderName.trim(),
    },
    idCardNumber: step6.idCardNumber,
    identityDocument: step6.identityDocument,
    farmDocument: step6.farmDocument,
    agreedToTerms: step6.agreedToTerms,
  }
}
