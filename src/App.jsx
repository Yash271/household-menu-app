import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShoppingBasket, CalendarDays, Utensils, History, Plus, Trash2, Shuffle, Check, ChevronDown, Leaf, Cloud, AlertCircle } from 'lucide-react';
import { GROCERIES, DISHES } from './data.js';
import { supabase } from './supabase.js';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MEALS = ['Breakfast', 'Lunch', 'Dinner'];
const STORE_KEY = 'household-menu-v1';

function readState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { groceries: [], menu: null, history: [], skipped: {}, customGroceries: [], customDishes: [] };
}
function pickRandom(list) {
  if (!list.length) return null;
  return list[Math.floor(Math.random() * list.length)];
}
// Core ingredients determine whether a dish can be made from the selected groceries.
// Vermicelli is the defining ingredient for both vermicelli dishes; add-ons are optional.
function coreGroceries(dish) {
  const n = dish.name.toLowerCase();
  if (n.includes('vermicelli upma') || n === 'vegetable sevai') return ['Vermicelli (Seviyan)'];
  if (n.includes('poha')) return ['Poha', ...(n.includes('kanda') ? ['Onion'] : []), ...(n.includes('batata') ? ['Potato'] : []), ...(n.includes('vegetable') ? ['Carrot'] : [])];
  if (n.includes('upma')) return ['Suji / Rawa'];
  if (n.includes('dosa')) return ['Dosa batter', ...(n.includes('onion') ? ['Onion'] : []), ...(n.includes('masala') ? ['Potato'] : [])];
  if (n.includes('uttapam')) return ['Dosa batter', ...(n.includes('onion') ? ['Onion'] : []), ...(n.includes('vegetable') ? ['Carrot'] : [])];
  if (n === 'besan chilla') return ['Besan'];
  if (n === 'moong dal chilla') return ['Moong dal'];
  if (n === 'suji chilla') return ['Suji / Rawa'];
  if (n.includes('paratha')) return ['Wheat flour (Atta)', ...(n.includes('gobi') ? ['Cauliflower'] : n.includes('methi') ? ['Fenugreek leaves (Methi)'] : ['Potato'])];
  if (n.includes('thepla')) return ['Wheat flour (Atta)', 'Fenugreek leaves (Methi)'];
  if (n.includes('sabudana')) return ['Sabudana'];
  if (n.includes('sandwich')) return ['Bread', ...(n.includes('aloo') ? ['Potato'] : [])];
  if (n.includes('omelette') || n.startsWith('egg ')) return ['Eggs'];
  if (n.includes('paneer')) return ['Paneer', ...(n.includes('palak') ? ['Spinach'] : []), ...(n.includes('methi') ? ['Fenugreek leaves (Methi)'] : []), ...(n.includes('matar') ? ['Green peas'] : []), ...(n.includes('capsicum') ? ['Capsicum'] : [])];
  if (n.includes('soya')) return ['Soya chunks', ...(n.includes('aloo') ? ['Potato'] : [])];
  if (n.includes('matki')) return ['Moth beans (Matki)'];
  if (n.includes('moong usal') || n.includes('green moong')) return ['Whole green moong'];
  if (n.includes('moong dal')) return ['Moong dal'];
  if (n.includes('sprout')) return ['Mixed sprouts'];
  if (n.includes('kala chana')) return ['Kala chana'];
  if (n.includes('chole') || n.includes('chana masala')) return ['Kabuli chana'];
  if (n.includes('lauki chana dal')) return ['Bottle gourd (Lauki)', 'Chana dal'];
  if (n.includes('chana dal')) return ['Chana dal'];
  if (n.includes('rajma')) return ['Rajma'];
  if (n.includes('lobia')) return ['Lobia (Black-eyed peas)'];
  if (n.includes('white peas')) return ['White peas'];
  if (n.includes('haricot')) return ['Haricot beans'];
  if (n.includes('toor dal') || n === 'dal fry') return ['Toor dal'];
  if (n.includes('masoor')) return ['Masoor dal'];
  if (n.includes('dal makhani')) return ['Urad dal', 'Whole masoor'];
  if (n.includes('mixed dal')) return ['Panchmel mix dal'];
  if (n.includes('dal palak')) return ['Toor dal', 'Spinach'];
  if (n.includes('dal chawal')) return ['Rice', 'Toor dal', 'Potato'];
  if (n.includes('vegetable korma')) return ['Potato', 'Carrot', 'Green peas', 'Cauliflower'];
  if (n.includes('tomato rice')) return ['Rice', 'Tomato'];
  if (n.includes('rice') || n.includes('pulao') || n.includes('khichdi')) {
    const needs = ['Rice'];
    if (n.includes('peas')) needs.push('Green peas');
    if (n.includes('khichdi')) needs.push('Moong dal');
    if (n.includes('vegetable')) needs.push('Carrot', 'Green peas');
    return needs;
  }
  const needs = [];
  if (n.includes('aloo') || n.includes('potato')) needs.push('Potato');
  if (n.includes('gobi') || n.includes('cauliflower')) needs.push('Cauliflower');
  if (n.includes('matar') || n.includes('peas')) needs.push('Green peas');
  if (n.includes('palak') || n.includes('spinach')) needs.push('Spinach');
  if (n.includes('methi')) needs.push('Fenugreek leaves (Methi)');
  if (n.includes('bhindi')) needs.push('Ladyfinger (Bhindi)');
  if (n.includes('cabbage')) needs.push('Cabbage');
  if (n.includes('lauki')) needs.push('Bottle gourd (Lauki)');
  if (n.includes('turai')) needs.push('Ridge gourd (Turai)');
  if (n.includes('baingan')) needs.push(n.includes('bharwa') ? 'Brinjal – Small' : n.includes('bharta') ? 'Bharta brinjal' : 'Brinjal – Large');
  if (n.includes('capsicum') || n.includes('shimla mirch')) needs.push('Capsicum');
  if (n.includes('gawar') || n.includes('cluster beans')) needs.push('Cluster beans (Gawar)');
  if (n.includes('beans')) needs.push('French beans');
  if (n.includes('dill leaves')) needs.push('Dill leaves (Shepu)');
  if (n.includes('amaranth')) needs.push('Amaranth leaves');
  if (n.includes('mixed vegetable')) needs.push('Carrot', 'Green peas', 'Cauliflower');
  return [...new Set(needs)];
}

const PERISHABLE_LEAFY = ['Spinach', 'Fenugreek leaves (Methi)', 'Dill leaves (Shepu)', 'Amaranth leaves'];
function dishFamily(dish) {
  const n = dish.name.toLowerCase();
  const rules = [
    [/sandwich/, 'sandwich'], [/poha/, 'poha'], [/upma/, 'upma'],
    [/dosa|uttapam/, 'dosa-batter'], [/chilla/, 'chilla'],
    [/paratha/, 'paratha'], [/thepla/, 'thepla'], [/sabudana/, 'sabudana'],
    [/sevai/, 'sevai'], [/omelette/, 'egg-breakfast'],
    [/egg (curry|bhurji|masala)/, 'egg-main'],
    [/dal chawal/, 'dal-chawal'], [/pulao/, 'pulao'], [/khichdi/, 'khichdi'],
    [/bharta/, 'baingan-bharta'], [/baingan/, 'baingan-sabzi'],
    [/aloo (gobi|matar|capsicum|methi|palak|beans|shimla mirch)/, 'potato-mixed-sabzi'],
    [/gobi (masala|matar)/, 'gobi-sabzi'], [/bhindi/, 'bhindi'],
    [/cabbage/, 'cabbage'], [/lauki/, 'lauki'], [/turai/, 'turai'],
    [/methi/, 'methi-sabzi'], [/palak|spinach/, 'spinach-sabzi'],
    [/paneer/, 'paneer'], [/soya/, 'soya'],
    [/matki/, 'matki'], [/moong usal/, 'moong-usal'],
    [/sprouts/, 'sprouts'], [/kala chana/, 'kala-chana'],
    [/chole|chana masala/, 'chole'], [/rajma/, 'rajma'],
    [/lobia/, 'lobia'], [/white peas/, 'white-peas'],
    [/haricot/, 'haricot'], [/dal fry|toor dal|moong dal|masoor dal|chana dal|mixed dal|dal palak|dal makhani/, 'dal']
  ];
  return rules.find(([pattern]) => pattern.test(n))?.[1] || dish.name;
}

// Whole-week constraint search: it reserves slots for every selected perishable
// leafy vegetable and, when eggs are selected, exactly 12 eggs across Wed/Fri.
function makeMenu(state) {
  const selected = new Set(state.groceries || []);
  const mandatoryLeafy = PERISHABLE_LEAFY.filter(item => selected.has(item));
  const wantsEggs = selected.has('Eggs');
  const slots = [];
  for (const day of DAYS) for (const meal of MEALS) {
    if (!state.skipped?.[day]?.[meal]) slots.push({ day, meal });
  }
  const dishes = [...DISHES, ...(state.customDishes || [])];
  const candidatesFor = ({ day, meal }) => {
    const categories = meal === 'Breakfast'
      ? ['Breakfast']
      : meal === 'Lunch'
        ? ['Lunch – Vegetable dishes', 'Lunch – Paneer and protein', 'Lunch – Rice dishes']
        : ['Dinner – Vegetable dishes', 'Dinner – Dal and pulses', 'Dinner – Paneer and special dishes', 'Dinner – Rice and special dinners'];
    return dishes.filter(d => categories.includes(d.category) &&
      (meal !== 'Lunch' || !d.watery) &&
      (!d.egg || (wantsEggs && ['Wednesday', 'Friday'].includes(day))) &&
      (d.egg || !/^Egg /.test(d.name)) &&
      coreGroceries(d).every(item => selected.has(item)));
  };
  const slotsWithCandidates = slots.map(slot => ({ ...slot, options: candidatesFor(slot) }));
  if (slotsWithCandidates.some(s => !s.options.length)) {
    return { error: 'Some meal slots have no eligible dishes with the groceries selected. Add the core ingredients for more approved dishes or mark the cook-unavailable slots as skipped.' };
  }
  if (wantsEggs) {
    const eggDaysAvailable = ['Wednesday', 'Friday'].every(day =>
      slotsWithCandidates.some(s => s.day === day && s.options.some(d => d.egg)));
    if (!eggDaysAvailable) {
      return { error: 'Eggs are selected, so one egg meal is required on both Wednesday and Friday. Unskip at least one eligible meal on each day and try again.' };
    }
  }
  const required = new Set(mandatoryLeafy);
  const shuffled = arr => [...arr].sort(() => Math.random() - 0.5);
  const orderedSlots = shuffled(slotsWithCandidates).sort((a, b) => {
    const aEgg = wantsEggs && ['Wednesday', 'Friday'].includes(a.day) ? 0 : 1;
    const bEgg = wantsEggs && ['Wednesday', 'Friday'].includes(b.day) ? 0 : 1;
    return aEgg - bEgg || a.options.length - b.options.length;
  });
  const chosen = [];
  let visits = 0;
  const maxVisits = 120000;
  function search(index, usedNames, usedFamilies, covered, eggMeals, dalWedges) {
    if (++visits > maxVisits) return false;
    if (index === orderedSlots.length) {
      return [...required].every(x => covered.has(x)) &&
        (!wantsEggs || eggMeals.length === 2);
    }
    const slot = orderedSlots[index];
    const mustUseEgg = wantsEggs && ['Wednesday', 'Friday'].includes(slot.day) &&
      !eggMeals.some(x => x.day === slot.day);
    const canStillUseEgg = wantsEggs && ['Wednesday', 'Friday'].some(day =>
      !eggMeals.some(x => x.day === day) &&
      orderedSlots.slice(index).some(s => s.day === day && s.options.some(d => d.egg)));
    let options = shuffled(slot.options).filter(d => {
      if (d.name === 'Dal Chawal + Potato Wedges') return dalWedges < 3;
      if (usedNames.has(d.name)) return false;
      if (usedFamilies.has(dishFamily(d))) return false;
      if (d.egg && (!['Wednesday', 'Friday'].includes(slot.day) || eggMeals.some(x => x.day === slot.day))) return false;
      if (mustUseEgg && !d.egg && slot.options.some(x => x.egg)) return false;
      if (wantsEggs && !d.egg && canStillUseEgg && index === orderedSlots.length - 1) return false;
      return true;
    });
    // If an egg is required this day, put egg choices first to reserve the weekly allocation.
    if (mustUseEgg) options = [...options.filter(d => d.egg), ...options.filter(d => !d.egg)];
    for (const dish of options) {
      const nextCovered = new Set(covered);
      coreGroceries(dish).forEach(item => { if (required.has(item)) nextCovered.add(item); });
      if (dish.egg) eggMeals.push({ day: slot.day, meal: slot.meal });
      chosen[index] = { ...slot, dish };
      if (dish.name !== 'Dal Chawal + Potato Wedges') usedNames.add(dish.name);
      const family = dishFamily(dish);
      if (dish.name !== 'Dal Chawal + Potato Wedges') usedFamilies.add(family);
      const ok = search(index + 1, usedNames, usedFamilies, nextCovered, eggMeals,
        dalWedges + (dish.name === 'Dal Chawal + Potato Wedges' ? 1 : 0));
      if (ok) return true;
      if (dish.egg) eggMeals.pop();
      if (dish.name !== 'Dal Chawal + Potato Wedges') usedNames.delete(dish.name);
      if (dish.name !== 'Dal Chawal + Potato Wedges') usedFamilies.delete(family);
    }
    return false;
  }
  const success = search(0, new Set(), new Set(), new Set(), [], 0);
  if (!success) return { error: wantsEggs
    ? 'Could not build a complete menu that uses all 12 selected eggs and every selected leafy vegetable without repeating dish types. Review skipped meals or selected groceries and try again.'
    : 'Could not build a complete menu that uses every selected leafy vegetable without repeating dish types. Review skipped meals or selected groceries and try again.' };
  const menu = Object.fromEntries(DAYS.map(day => [day, Object.fromEntries(MEALS.map(meal => [meal, null]))]));
  chosen.forEach(({ day, meal, dish }) => {
    menu[day][meal] = dish.egg ? { ...dish, eggCount: 6 } : dish;
  });
  return { menu };
}
function dateLabel() {
  return new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function App() {
  const [state, setState] = useState(readState);
  const [tab, setTab] = useState('Menu');
  const [search, setSearch] = useState('');
  const [newItem, setNewItem] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showSkip, setShowSkip] = useState(false);
  const [notice, setNotice] = useState(supabase ? 'Connecting to shared household data…' : 'Local preview — cloud not connected');
  const [cloudReady, setCloudReady] = useState(false);
  const lastGroceryChangeAt = useRef(0);
  useEffect(() => {
    let active = true;
    async function loadSharedState() {
      if (!supabase) { setCloudReady(true); return; }
      const { data, error } = await supabase.from('household_state').select('payload').eq('id', 'main').maybeSingle();
      if (!active) return;
      if (error) { setNotice('Cloud connection error'); setCloudReady(true); return; }
      if (data?.payload && Object.keys(data.payload).length) setState(data.payload);
      setNotice('Shared cloud data connected');
      setCloudReady(true);
    }
    loadSharedState();
    const channel = supabase?.channel('household-menu-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'household_state', filter: 'id=eq.main' }, payload => {
        if (payload.new?.payload) {
          // Ignore a stale cloud echo briefly after a local grocery tap.
          if (Date.now() - lastGroceryChangeAt.current < 1800) return;
          setState(current => JSON.stringify(current) === JSON.stringify(payload.new.payload) ? current : payload.new.payload);
          setNotice('Updated from another device');
        }
      }).subscribe();
    return () => { active = false; if (channel) supabase.removeChannel(channel); };
  }, []);
  useEffect(() => {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    if (!cloudReady || !supabase) return;
    const timer = setTimeout(async () => {
      const { error } = await supabase.from('household_state').upsert({ id: 'main', payload: state, updated_at: new Date().toISOString() });
      setNotice(error ? 'Cloud save failed' : 'Synced with household');
    }, 450);
    return () => clearTimeout(timer);
  }, [state, cloudReady]);
  const groceryGroups = useMemo(() => {
    const groups = {};
    GROCERIES.forEach(g => { (groups[g.category] ||= []).push(g.name); });
    return groups;
  }, []);
  const allGroceries = [...GROCERIES.map(g => g.name), ...(state.customGroceries || [])];
  const chosen = new Set(state.groceries);
  const filteredGroceries = allGroceries.filter(n => n.toLowerCase().includes(search.toLowerCase()));
  const dishCategories = [...new Set(DISHES.map(d => d.category))];
  const filteredDishes = [...DISHES, ...(state.customDishes || [])].filter(d =>
    (selectedCategory === 'All' || d.category === selectedCategory) && d.name.toLowerCase().includes(search.toLowerCase())
  );

  function toggleGrocery(name) {
    lastGroceryChangeAt.current = Date.now();
    setState(s => ({ ...s, groceries: (s.groceries || []).includes(name) ? s.groceries.filter(x => x !== name) : [...(s.groceries || []), name] }));
  }
  function deleteHistoryItem(historyIndex) {
    if (!confirm('Delete this saved menu from history? This cannot be undone.')) return;
    setState(s => ({ ...s, history: s.history.filter((_, index) => index !== historyIndex) }));
    setNotice('Saved menu deleted from history');
  }
  function addGrocery() {
    const name = newItem.trim();
    if (!name || allGroceries.some(x => x.toLowerCase() === name.toLowerCase())) return;
    setState(s => ({ ...s, customGroceries: [...s.customGroceries, name] }));
    setNewItem('');
  }
  function generate() {
    if (!state.groceries?.length) {
      setNotice('Select your groceries before generating a menu');
      setTab('Groceries');
      return;
    }
    const result = makeMenu(state);
    if (result.error) {
      setNotice(result.error);
      return;
    }
    const entry = state.menu ? [...state.history, { date: dateLabel(), menu: state.menu }] : state.history;
    setState(s => ({ ...s, menu: result.menu, history: entry, groceries: [], skipped: {} }));
    setNotice('New menu generated · selected groceries and cook skips cleared');
    setTab('Menu');
  }
  function toggleSkip(day, meal) {
    setState(s => ({ ...s, skipped: { ...s.skipped, [day]: { ...s.skipped?.[day], [meal]: !s.skipped?.[day]?.[meal] } } }));
  }
  function clearWeek() {
    if (!confirm('Clear the current menu?')) return;
    setState(s => ({ ...s, menu: null }));
  }

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Utensils size={19}/></div><div><strong>Our Table</strong><span>Household meal planner</span></div></div>
      <div className="cloud-status"><span className="status-dot"/>{notice}</div>
    </header>
    <main>
      <section className="welcome">
        <div><p className="eyebrow">THE HOUSEHOLD KITCHEN</p><h1>What's cooking<br/><em>this week?</em></h1><p className="intro">Plan groceries, shuffle the weekly menu, and keep everyone on the same page.</p></div>
        <div className="welcome-art"><div className="plate"><span>✳</span><Leaf size={42}/></div></div>
      </section>
      <nav className="tabs">
        {[
          ['Menu', CalendarDays], ['Groceries', ShoppingBasket], ['Dishes', Utensils], ['History', History]
        ].map(([name, Icon]) => <button key={name} className={tab === name ? 'tab active' : 'tab'} onClick={() => {setTab(name);setSearch('');}}><Icon size={17}/><span>{name}</span></button>)}
      </nav>

      {tab === 'Menu' && <section className="content">
        <div className="section-head"><div><p className="eyebrow">MONDAY — SATURDAY</p><h2>Weekly menu</h2><p className="muted">18 meal slots · no repeated dishes or dish families</p></div><button className="primary" onClick={generate}><Shuffle size={16}/> Generate menu</button></div>
        <div className="rule-note"><AlertCircle size={17}/><span>Selected eggs are allocated as 12 eggs across Wednesday and Friday. Selected leafy greens must appear in this week’s menu. Dal Chawal + Potato Wedges may appear up to three times.</span></div>
        <div className="skip-tools"><button className="text-button" onClick={() => setShowSkip(!showSkip)}><ChevronDown size={15}/> {showSkip ? 'Hide cook availability' : 'Cook unavailable? Skip a meal'}</button>{state.menu && <button className="text-button muted" onClick={clearWeek}>Clear menu</button>}</div>
        {showSkip && <div className="skip-panel"><p className="muted small">Select meals the cook will miss. These slots will be left empty when you generate the menu.</p>{DAYS.map(day => <div className="skip-day" key={day}><strong>{day}</strong>{MEALS.map(meal => <label key={meal}><input type="checkbox" checked={!!state.skipped?.[day]?.[meal]} onChange={() => toggleSkip(day,meal)}/>{meal}</label>)}</div>)}</div>}
        {!state.menu ? <div className="empty-state"><div className="empty-icon"><CalendarDays size={30}/></div><h3>Your week is waiting</h3><p>Generate a random menu using the household's approved dishes.</p><button className="primary" onClick={generate}><Shuffle size={16}/> Generate first menu</button></div> :
          <div className="week-grid">{DAYS.map((day,i) => <article className="day-card" key={day}><div className="day-title"><span className="day-number">{String(i+1).padStart(2,'0')}</span><h3>{day}</h3></div>{MEALS.map(meal => <div className="meal-slot" key={meal}><span className="meal-label">{meal}</span>{state.menu[day]?.[meal] ? <strong>{state.menu[day][meal].name}{state.menu[day][meal].eggCount ? ` · ${state.menu[day][meal].eggCount} eggs` : ""}</strong> : <span className="no-meal">Skipped / not generated</span>}</div>)}</article>)}</div>}
      </section>}

      {tab === 'Groceries' && <section className="content">
        <div className="section-head"><div><p className="eyebrow">WEEKLY SHOPPING</p><h2>Grocery list</h2><p className="muted">{chosen.size} selected · unused items carry forward</p></div></div>
        <div className="add-row"><input value={newItem} onChange={e=>setNewItem(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addGrocery()} placeholder="Add an occasional grocery item"/><button className="icon-button" onClick={addGrocery}><Plus size={18}/></button></div>
        <input className="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search groceries…"/>
        {Object.entries(groceryGroups).map(([group,items]) => {const visible=items.filter(n=>filteredGroceries.includes(n));return visible.length ? <div className="grocery-group" key={group}><h3>{group}</h3><div className="grocery-grid">{visible.map(name=><button key={name} onClick={()=>toggleGrocery(name)} className={chosen.has(name)?'grocery-chip selected':'grocery-chip'}>{chosen.has(name)?<Check size={14}/>:<Plus size={14}/>} {name}</button>)}</div></div>:null})}
        {filteredGroceries.filter(n=>state.customGroceries.includes(n)).map(name=><button key={name} onClick={()=>toggleGrocery(name)} className={chosen.has(name)?'grocery-chip selected':'grocery-chip'}>{chosen.has(name)?<Check size={14}/>:<Plus size={14}/>} {name}</button>)}
        <div className="selected-box"><h3>Selected for this order</h3>{state.groceries.length ? <div className="selected-list">{state.groceries.map(name=><button key={name} onClick={()=>toggleGrocery(name)}>{name}<Trash2 size={13}/></button>)}</div> : <p className="muted small">Tap groceries above to add them to this week's order.</p>}</div>
      </section>}

      {tab === 'Dishes' && <section className="content">
        <div className="section-head"><div><p className="eyebrow">APPROVED HOUSEHOLD DATABASE</p><h2>Our dishes</h2><p className="muted">{DISHES.length} approved entries · category entries preserved</p></div></div>
        <input className="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search dishes…"/>
        <div className="category-scroll"><button className={selectedCategory==='All'?'category-pill active':'category-pill'} onClick={()=>setSelectedCategory('All')}>All</button>{dishCategories.map(c=><button key={c} className={selectedCategory===c?'category-pill active':'category-pill'} onClick={()=>setSelectedCategory(c)}>{c}</button>)}</div>
        <div className="dish-list">{filteredDishes.map((dish,i)=><div className="dish-row" key={dish.category+dish.name+i}><span className="dish-dot"/><div><strong>{dish.name}</strong><span>{dish.category}</span></div>{dish.egg&&<span className="egg-tag">Egg</span>}</div>)}</div>
      </section>}

      {tab === 'History' && <section className="content">
        <div className="section-head"><div><p className="eyebrow">PAST WEEKS</p><h2>Menu history</h2><p className="muted">Previous menus are view-only.</p></div></div>
        {state.history.length===0 ? <div className="empty-state"><div className="empty-icon"><History size={28}/></div><h3>No saved weeks yet</h3><p>Your previous menu will appear here when you generate a new one.</p></div> : [...state.history].map((entry,historyIndex)=>({entry,historyIndex})).reverse().map(({entry,historyIndex})=><article className="history-card" key={historyIndex}><div className="history-card-head"><h3>Week saved · {entry.date}</h3><button className="history-delete" onClick={()=>deleteHistoryItem(historyIndex)} aria-label="Delete this saved menu"><Trash2 size={15}/> Delete</button></div><div className="history-grid">{DAYS.map(day=><div key={day}><strong>{day}</strong>{MEALS.map(meal=><p key={meal}><span>{meal}: </span>{entry.menu?.[day]?.[meal]?.name || 'Skipped'}</p>)}</div>)}</div></article>)}
      </section>}
    </main>
    <footer><span>Our Table</span><span>Made for the household · v1</span></footer>
  </div>;
}