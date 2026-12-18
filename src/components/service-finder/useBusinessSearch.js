import {useEffect} from 'react'
import {useQuery, useQueryClient} from '@tanstack/react-query'
import {completeSearch, findBusinesses, searchKey} from './findBusinesses'

export default function useBusinessSearch(term) {
  const client = useQueryClient()
  const state = useQuery({
    queryKey:searchKey(term), queryFn:() => findBusinesses(term),
    enabled:!!term, staleTime:60000, retry:false, refetchOnWindowFocus:false,
  })
  const initial = state.data
  useEffect(() => {
    if (initial?.pending) void completeSearch(client, term, initial)
  }, [initial, term, client])
  return state
}
