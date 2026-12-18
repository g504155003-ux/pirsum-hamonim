import {normalize} from '../../shared/businessSearch.js'

// Judge coverage by credible alternatives outside the current results, not by a fixed minimum.
export function coverage({ranked,question,docs,query,city,notes,related}){
  if(!ranked.length)return {can_expand:!question,reason:question?'clarify':'empty'}
  const q=normalize(query)
  const count=q.match(/(?:^| )(?:תן לי |הצג |מחפש )?([1-9]|1\d|20) (?:עסקים|ספקים|אפשרויות|מקומות|הצעות)(?: |$)/)
  const goal=count?Number(count[1]):0
  if(ranked.length>=Math.max(goal,4)||goal&&ranked.length>=goal)return {can_expand:false}
  const ids=new Set(ranked.map(x=>x.id))
  const top=docs.find(d=>d.item.id===ranked[0].id)
  const alternatives=docs.filter(d=>!ids.has(d.item.id)&&d.score>=Math.max(13,(top?.score||0)*0.58))
  const narrow=!!city||notes.length>0||/(?:בלי |למעט |לא |ללא |רק |סושי |אופטי|גילוף|דווקא|במיוחד|ספציפי)/.test(q)
  const broad=!narrow&&(q.split(' ').length<=5||related.length>0)
  const enough=ranked[0].relevance>=94&&(!broad||!alternatives.length)
  const missing=goal>ranked.length||(!enough&&broad&&alternatives.length>=2&&ranked.length<3)
  return {can_expand:missing,reason:missing?'coverage':'sufficient'}
}

export function alternate(query,related){
  const terms=related.filter(x=>!normalize(query).split(' ').includes(x)).slice(0,5)
  const prefix=terms.length?'שירות מבוקש במילים קרובות — '+terms.join(' '):'איזה בעל מקצוע או שירות נותן מענה לבקשה הבאה'
  return query.length+prefix.length+3<=350?prefix+' — '+query:query.slice(0,350)
}

