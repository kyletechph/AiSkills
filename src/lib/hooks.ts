import { useMemo } from 'react'
import { getAis, getCategories, getSkills } from './api'
import { useData } from './useData'

export const useAis = () => useData('ais', getAis)
export const useCategories = () => useData('categories', getCategories)
export const useSkills = () => useData('skills', getSkills)

/** Published items only (admins see drafts through RLS, the public site must not). */
export function usePublishedSkills() {
  const q = useSkills()
  const data = useMemo(() => q.data?.filter((s) => s.published), [q.data])
  return { ...q, data }
}

export function useLookups() {
  const { data: ais } = useAis()
  const { data: categories } = useCategories()
  return useMemo(
    () => ({
      aiName: (slug: string) => ais?.find((a) => a.slug === slug)?.name ?? slug,
      categoryName: (slug: string) => categories?.find((c) => c.slug === slug)?.name ?? slug,
      ais: ais ?? [],
      categories: categories ?? [],
    }),
    [ais, categories],
  )
}
