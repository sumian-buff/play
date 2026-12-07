import { firstCity } from '../data/city-index.js';
import { issues, ranks } from '../core/editorial.js';
                                                       

export const destinations = {
  qingwan:{name:'晴湾'},
  suzhou:{name:'苏州'}
};
export const railRoute = {
  city:'suzhou', after:{city:firstCity,section:'ferry',rank:'editor'}, manga:'suzhou-departure',
  ticket:'desk-ticket-suzhou', arrival:'第一站 · 平江路',
  station:'train-station', window:'train-window', map:'city-map'
};
export function hasTicket(data                     ) {
  const {after}=railRoute;
  const issue=issues.findIndex(i=>i.city===after.city && i.sectionId===after.section);
  return issue>=0 && data.archive.length>issue &&
    ranks.findIndex(r=>r.id===data.job)>=ranks.findIndex(r=>r.id===after.rank);
}
export function issueLabel(index       ) {
  const issue=issues[index];
  if(issue.city==='suzhou')return '苏州第 '+issue.number+' 期 · 总第 '+(index+1)+' 期';
  return destinations[issue.city                             ].name+'游记 · 第 '+issue.number+' 期';
}
