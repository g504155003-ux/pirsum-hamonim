import {base44} from '@/api/base44Client'

export const searchKey = term => ['business-finder-8', term]
let sequence = 0

async function request(version, body) {
  const {data} = await base44.functions.invoke('smartSearchV' + version, body)
  if (data?.search_version !== version || !Array.isArray(data.results)) throw Error('Invalid search response')
  return data
}

function collect(data, initial) {
  const ids = [...(initial?.ids || [])], matches = {...initial?.matches}
  for (const b of data.results) {
    if (ids.length >= 20) break
    if (typeof b?.id !== 'string' || !b.id || ids.includes(b.id)) continue
    ids.push(b.id)
    matches[b.id] = {reason:b.match_reason || '', unverified:Array.isArray(b.unverified) ? b.unverified : []}
  }
  const partial = !!(data.partial || initial?.partial)
  if (!ids.length && partial) throw Error('החיפוש לא הושלם')
  return {ids, matches, partial, version:data.search_version, clarification:ids.length ? '' : data.clarification || initial?.clarification || '',
    pending:!initial && !!data.can_expand && ids.length < 20, requestKey:initial?.requestKey ?? ++sequence}
}

async function extend(query, initial) {
  try {
    return collect(await request(initial.version, {query, phase:'more', seen:initial.ids}), initial)
  } catch (error) {
    if (!initial.ids.length) throw error
    return {...initial, partial:true, pending:false}
  }
}

export async function findBusinesses(query) {
  const term = query.trim()
  if (!term || term.length > 500) throw Error('יש לקצר את הבקשה ל־500 תווים')
  let data
  try {
    data = await request(8, {query:term})
  } catch (error) {
    if ([400,401,403,429].includes(error?.status ?? error?.response?.status)) throw error
    data = await request(73, {query:term})
  }
  const initial = collect(data)
  return initial.pending && !initial.ids.length ? extend(term, initial) : initial
}

// Share one completion even when the user opens the assistant during a search.
export async function completeSearch(client, term, initial) {
  if (!initial?.pending) return initial
  const result = await client.fetchQuery({
    queryKey:['business-more-8', term, initial.requestKey],
    queryFn:() => extend(term, initial), staleTime:Infinity, retry:false,
  })
  const key = searchKey(term)
  if (client.getQueryData(key)?.requestKey === initial.requestKey) client.setQueryData(key, result)
  return result
}
