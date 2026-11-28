import { describe, expect, it } from 'bun:test'
import { AppToaster, toast, toastManager } from './toast'

describe('Base UI toast primitive', () => {
  it('exports toastManager, toast helpers, and AppToaster', () => {
    expect(typeof toastManager.add).toBe('function')
    expect(typeof toast.info).toBe('function')
    expect(typeof toast.success).toBe('function')
    expect(typeof toast.error).toBe('function')
    expect(typeof AppToaster).toBe('function')
  })
})
