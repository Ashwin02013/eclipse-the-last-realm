import { run } from '../core/RunState';
import { ITEMS, STAT_NAMES, type Slot, type Stats } from '../data/items';
import { MATS } from '../data/realm';
import { FLOW, REMEDY, SURVIVAL, type Remedy } from '../data/survival';
import { health } from '../systems/combat/Health';
import type { Input } from '../systems/input/Input';

export const ICON: Record<string, string> = {
  sword: '<path d="M19 3 9 13M6 11l5 5M8 14l-5 5M19 3h-4M19 3v4"/>', greatsword: '<path d="M20 2 9 13l2 2L22 4V2zM5 11l6 6M8 14l-5 6"/>', bow: '<path d="M5 3c9 1 14 6 15 15M5 3l15 15M3 21 14 10M3 21v-4M3 21h4"/>',
  spear: '<path d="M3 21 16 8M21 3l-7 3 4 4 3-7zM9 12l3 3"/>', twins: '<path d="M4 3l11 13M20 3 9 16M13 17l4-3M11 17l-4-3M16 18l3 3M8 18l-3 3"/>', staff: '<path d="M7 22V9c0-7 10-7 10-1 0 4-5 4-5 1"/><path d="M12 13v1"/>', slam: '<path d="M12 3v11M7 9l5 5 5-5M3 20h5l2-3 2 3 2-3 2 3h5"/>',
  cinder: '<path d="M3 20c3-3 6 0 9-2s6-1 9 1M7 14c-2-4 2-5 2-9 4 3 5 6 3 10M15 14c0-3 2-3 2-6 2 2 3 4 1 7"/>', still: '<path d="M6 3h12M6 21h12M7 3c0 6 10 6 10 18M17 3c0 6-10 6-10 18"/>', glide: '<path d="M2 9c5-5 15-5 20 0-4-1-6 0-7 3-2-2-4-2-6 0-1-3-3-4-7-3zM12 12v9"/>',
  ward: '<path d="M12 3 5 6v6c0 5 3 8 7 9 4-1 7-4 7-9V6z"/>', step: '<path d="M4 12h9M10 7l5 5-5 5M18 5v14"/>', celestial: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  flame: '<path d="M12 21c-4 0-7-3-7-7 0-3 2-5 3-7 1 2 2 2 2 2 0-3 1-5 3-7 0 4 6 7 6 12 0 4-3 7-7 7z"/><path d="M12 21c-2 0-3-1-3-3s2-3 3-5c1 2 3 3 3 5s-1 3-3 3z"/>', double: '<path d="M6 13l6-6 6 6M6 19l6-6 6 6"/>', wall: '<path d="M18 3v18M6 20c0-4 4-4 4-8s4-4 4-8M14 4h-4M14 4v4"/>',
};
ICON.medicine = REMEDY.medicine.icon; ICON.adrenaline = REMEDY.adrenaline.icon;
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const pct = (a: number, b: number) => `calc(${Math.max(0, Math.min(1, a / b)) * 100}% - 4px)`;
export function vitals(input: Input) {
  const d = run.data, hot = d.energy >= run.flameCost, w = d.equipped.weapon;
  const key = [Math.round(d.hp), Math.round(d.bonus * 2), Math.ceil(health.left), d.medicine, d.adrenaline, health.refuse('medicine'), health.refuse('adrenaline'), Math.floor(run.flow * 2), run.maxHp, Math.round(d.energy * 2), run.maxEnergy, d.xp, d.level, d.flasks, d.maxFlasks, d.glints, w, hot, JSON.stringify(d.abilities), Math.floor(run.charge), Math.ceil(run.celestial), d.trial ? Math.floor(d.playtime) : 0, input.device, input.label('ability'), input.label('attack')].join();
  const kit = () => `<div>${icon(w)}${input.label('attack')}</div>${d.abilities.flame ? `<div class="${hot ? 'hot' : 'no'}">${icon('flame')}${input.label('ability')}</div>` : ''}${d.abilities.double ? `<div>${icon('double')}Twice</div>` : ''}${d.abilities.wall ? `<div>${icon('wall')}Climb</div>` : ''}${d.abilities.slam ? `<div>${icon('slam')}Slam</div>` : ''}${d.abilities.ward ? `<div>${icon('ward')}Ward</div>` : ''}${d.abilities.step ? `<div>${icon('step')}Step</div>` : ''}${d.abilities.still ? `<div class="${d.energy >= 30 ? 'hot' : 'no'}">${icon('still')}Still</div>` : ''}${d.abilities.glide ? `<div>${icon('glide')}Glide</div>` : ''}${d.abilities.celestial ? `<div class="${run.celestial > 0 || run.charge >= 100 ? 'hot' : 'no'}">${icon('celestial')}${run.celestial > 0 ? Math.ceil(run.celestial) : `${Math.floor(run.charge)}%`}</div>` : ''}`;
  return {
    key,
    html: () => `<div class="vit"><div class="sun"><svg viewBox="0 0 74 74"><circle cx="37" cy="37" r="30" fill="#070b14"/><circle cx="37" cy="37" r="32" fill="none" stroke="rgba(233,189,126,.25)" stroke-width="3"/><circle class="xp" cx="37" cy="37" r="32" fill="none" stroke="#ff9d47" stroke-width="3.5" stroke-dasharray="201" transform="rotate(-90 37 37)"/></svg><b></b></div><div class="bars"><div class="hpr"><div class="bar hp"><i class="lag"></i><i class="fill"></i><em></em></div><div class="bar bx"><i class="fill"></i><em></em></div></div><div class="bar en"><i class="fill"></i></div><div class="sub"><span class="flasks"></span><span class="gl"></span><span class="bag"></span><span class="flow"><i></i><i></i><i></i></span></div></div></div><div class="kit"></div>`,
    patch: (el: HTMLElement) => {
      const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!; q('.sun b').textContent = String(d.level); q('.xp').setAttribute('stroke-dashoffset', String(201 * (1 - d.xp / run.xpNeeded())));
      q('.hp').style.width = `${170 + run.maxHp * 1.05}px`; q('.en').style.width = `${120 + run.maxEnergy * 1.1}px`; q('.hp .fill').style.width = q('.hp .lag').style.width = pct(d.hp, run.maxHp); q('.en .fill').style.width = pct(d.energy, run.maxEnergy);
      q('.hp em').textContent = `${Math.max(d.hp > 0 ? 1 : 0, Math.round(d.hp))} / ${run.maxHp}`; const on = d.bonus > 0; q('.bx').classList.toggle('on', on); el.classList.toggle('rush', on); q('.bx').style.width = on ? `${Math.min(190, Math.max(96, run.maxHp * 0.525))}px` : '0px'; q('.bx .fill').style.width = pct(d.bonus, health.bonusMax); q('.bx em').textContent = on ? `+${Math.ceil(d.bonus)}  ${Math.ceil(health.left)}s` : '';
      { const f = q('.flow'), n = run.flowTier; f.classList.toggle('on', run.flow > 0.5); f.classList.toggle('full', n === 3); [...f.children].forEach((e, i) => { const lo = i ? FLOW.steps[i - 1] : 0; (e as HTMLElement).style.setProperty('--f', `${Math.max(0, Math.min(1, (run.flow - lo) / (FLOW.steps[i] - lo))) * 100}%`); }); }
      q('.bag').innerHTML = (['medicine', 'adrenaline'] as Remedy[]).filter((k) => d[k] > 0 || run.has(`had_${k}`)).map((k) => `<b class="${k} ${health.refuse(k) ? 'no' : ''}">${icon(k)}${d[k]}<small>/${SURVIVAL[k].limit}</small>${input.device === 'touch' ? '' : `<kbd>${input.label(k)}</kbd>`}</b>`).join('');
      q('.flasks').innerHTML = Array.from({ length: d.maxFlasks }, (_, i) => `<i class="${i < d.flasks ? 'on' : ''}"></i>`).join(''); q('.gl').textContent = d.trial ? `Keeper ${d.trial.i + 1} of 25, ${clock(d.playtime)}` : String(d.glints); el.classList.toggle('low', d.hp < run.maxHp * 0.28); q('.kit').innerHTML = kit();
    },
  };
}
const icon = (n: string) => `<svg viewBox="0 0 24 24">${ICON[n]}</svg>`;

/** Item panel with a comparison against what is equipped. */
export function gearSide(id: string | null): string {
  const d = run.data; if (!id) return `<h2>Emberborn</h2><div class="k">Level ${d.level}</div><div class="st"><span>Health</span><b>${Math.ceil(d.hp)} / ${run.maxHp}</b></div><div class="st"><span>Energy</span><b>${Math.floor(d.energy)} / ${run.maxEnergy}</b></div><div class="st"><span>Attack</span><b>${Math.round(run.attackPower(d.equipped.weapon))}</b></div><div class="st"><span>Damage resisted</span><b>${Math.round(run.stat('guard') * 100)}%</b></div><div class="st"><span>Glints</span><b>${d.glints}</b></div>${Object.entries(MATS).filter(([k]) => d.mats[k]).map(([k, m]) => `<div class="st"><span>${m.name}</span><b>${d.mats[k]}</b></div>`).join('')}`;
  const it = ITEMS[id], rows: [string, number, number, string][] = [], eq = it.kind === 'vessel' ? null : d.equipped[it.kind as Slot], o = eq ? ITEMS[eq] : null;
  if (it.kind === 'weapon') rows.push(['Attack', Math.round(run.attackPower(id)), Math.round(run.attackPower(eq!)), '']); else for (const k of Object.keys(STAT_NAMES) as (keyof Stats)[]) { const [n, pc] = STAT_NAMES[k], v = (x?: number) => (pc ? Math.round((x ?? 0) * 100) : x ?? 0); rows.push([n, v(it[k]), v(o?.[k]), pc ? '%' : '']); }
  const same = eq === id, t = d.temper[id] ?? 0;
  return `<h2>${it.name}</h2><div class="k">${it.rarity[0].toUpperCase() + it.rarity.slice(1)} ${it.kind === 'helm' ? 'helmet' : it.kind}${t ? `, tempered ${t}` : ''}</div><p>${it.text}</p>${it.pace ? `<div class="st"><span>Speed</span><b>${it.pace}</b></div>` : ''}${rows.filter(([, a, b]) => a || (!same && b)).map(([n, a, b, u]) => { const df = Math.round((a - b) * 10) / 10; return `<div class="st"><span>${n}</span><b>${a}${u}${!same && df ? ` <span class="${df > 0 ? 'up' : 'dn'}">(${df > 0 ? '+' : ''}${df})</span>` : ''}</b></div>`; }).join('')}<p class="k" style="margin:16px 0 0">${same ? (it.kind === 'weapon' ? 'Equipped' : 'Equipped. Select to remove') : 'Select to equip'}</p>`;
}
