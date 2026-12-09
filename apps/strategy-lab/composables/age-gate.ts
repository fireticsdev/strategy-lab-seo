const STORAGE_KEY = 'strategy-lab:age-confirmed'

export interface AgeGate {
  isAgeConfirmed: Ref<boolean>
  restoreAgeConfirmed: () => void
  setAgeConfirmed: () => void
}

export function useAgeGate(): AgeGate {
  const isAgeConfirmed = useState('age-confirmed', () => false)

  return {
    isAgeConfirmed,
    restoreAgeConfirmed() {
      try {
        isAgeConfirmed.value = localStorage.getItem(STORAGE_KEY) === '1'
      } catch {
        isAgeConfirmed.value = false
      }
    },
    setAgeConfirmed() {
      isAgeConfirmed.value = true
      try {
        localStorage.setItem(STORAGE_KEY, '1')
      } catch {
        // Storage can be blocked; the answer then lives for this visit only.
      }
    },
  }
}
