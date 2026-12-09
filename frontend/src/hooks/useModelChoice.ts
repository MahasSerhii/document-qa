import { useCallback, useEffect, useState, type ChangeEvent } from 'react'

export const CUSTOM_CHOICE = '__custom__'

export const useModelChoice = (
  providerId: string | undefined,
  models: string[],
  value: string,
  onChange: (model: string) => void,
) => {
  const [isCustom, setIsCustom] = useState(false)

  useEffect(() => {
    setIsCustom(Boolean(value) && !models.includes(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [providerId, models])

  const choose = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      const choice = event.target.value
      setIsCustom(choice === CUSTOM_CHOICE)
      onChange(choice === CUSTOM_CHOICE ? '' : choice)
    },
    [onChange],
  )
  const type = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value),
    [onChange],
  )

  return { models, isCustom, selected: isCustom ? CUSTOM_CHOICE : value, choose, type }
}
