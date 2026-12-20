import {SCREEN_GROUPS} from './display-model.js';
import {cleanGrid} from './grid-model.js';
// LAN HTTP may lack randomUUID. These local keys never authenticate a session.
export function localPreferenceId(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte=>byte.toString(16).padStart(2,'0')).join('');
}

export function instrumentOrder(domain, saved = []) {
  const ids = SCREEN_GROUPS.filter(g => g.domain === domain || g.domain === 'both').map(g => g.id);
  // Append newly introduced groups without losing an older tablet's saved order.
  return [...new Set([...(Array.isArray(saved) ? saved : []).filter(id => ids.includes(id)), ...ids])];
}

// Only local presentation preferences are persisted here, never commands or credentials.
export function instrumentPreferences(saved) {
  const defaults = {columns: '2', hidden: {ship: ['assists', 'performance'], foot: ['performance']}};
  const source = saved && typeof saved === 'object' ? saved : {};
  return {
    columns: ['1', '2', '3'].includes(source.columns) ? source.columns : defaults.columns,
    modeColumns: Object.fromEntries(['ship','foot'].map(domain=>[domain,['1','2','3'].includes(source.modeColumns?.[domain])?source.modeColumns[domain]:['1','2','3'].includes(source.columns)?source.columns:defaults.columns])),
    grid: Object.fromEntries(['ship','foot'].map(domain=>[domain,cleanGrid(source.grid?.[domain],instrumentOrder(domain))])),
    hidden: Object.fromEntries(['ship', 'foot'].map(domain => [domain,
      Array.isArray(source.hidden?.[domain])
        ? [...new Set(source.hidden[domain].filter(id => instrumentOrder(domain).includes(id)))]
        : [...defaults.hidden[domain]]])),
    order: Object.fromEntries(['ship', 'foot'].map(domain => [domain, instrumentOrder(domain, source.order?.[domain])]))
  };
}

export function moveInstrument(settings, domain, id, direction) {
  const next = instrumentPreferences(settings);
  if (!['ship', 'foot'].includes(domain) || ![-1, 1].includes(direction)) return next;
  const order = next.order[domain], from = order.indexOf(id), to = from + direction;
  if (from >= 0 && to >= 0 && to < order.length) {[order[from], order[to]] = [order[to], order[from]];next.grid[domain]={};}
  return next;
}
