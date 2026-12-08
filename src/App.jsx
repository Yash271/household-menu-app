import React, { useEffect, useMemo, useState } from 'react';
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
function makeMenu(state) {
  const used = new Set();
  const menu = {};
  for (const day of DAYS) {
    menu[day] = {};
    for (const meal of MEALS) {
      if (state.skipped?.[day]?.[meal]) { menu[day][meal] = null; continue; }
      const categories = meal === 'Breakfast'
        ? ['Breakfast']
        : meal === 'Lunch'
          ? ['Lunch – Vegetable dishes', 'Lunch – Paneer and protein', 'Lunch – Rice dishes']
          : ['Dinner – Vegetable dishes', 'Dinner – Dal and pulses', 'Dinner – Paneer and special dishes', 'Dinner – Rice and special dinners'];
      let options = [...DISHES, ...(state.customDishes || [])].filter(d => categories.includes(d.category));
      if (meal === 'Lunch') options = options.filter(d => !d.watery);
      if (day !== 'Wednesday' && day !== 'Friday') options = options.filter(d => !d.egg);
      options = options.filter(d => {
        if (d.egg && !['Wednesday', 'Friday'].includes(day)) return false;
        if (used.has(d.name)) return false;
        if (d.name === 'Dal Chawal + Potato Wedges') return (menu._dalWedges || 0) < 3;
        return true;
      });
      const chosen = pickRandom(options);
      menu[day][meal] = chosen;
      if (chosen) {
        used.add(chosen.name);
        if (chosen.name === 'Dal Chawal + Potato Wedges') menu._dalWedges = (menu._dalWedges || 0) + 1;
      }
    }
  }
  delete menu._dalWedges;
  return menu;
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
    setState(s => ({ ...s, groceries: s.groceries.includes(name) ? s.groceries.filter(x => x !== name) : [...s.groceries, name] }));
  }
  function addGrocery() {
    const name = newItem.trim();
    if (!name || allGroceries.some(x => x.toLowerCase() === name.toLowerCase())) return;
    setState(s => ({ ...s, customGroceries: [...s.customGroceries, name] }));
    setNewItem('');
  }
  function generate() {
    const next = makeMenu(state);
    const entry = state.menu ? [...state.history, { date: dateLabel(), menu: state.menu }] : state.history;
    setState(s => ({ ...s, menu: next, history: entry }));
    setNotice('New menu generated');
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
        <div className="section-head"><div><p className="eyebrow">MONDAY — SATURDAY</p><h2>Weekly menu</h2><p className="muted">18 meal slots · no repeated dishes</p></div><button className="primary" onClick={generate}><Shuffle size={16}/> Generate menu</button></div>
        <div className="rule-note"><AlertCircle size={17}/><span>Egg dishes are only eligible on Wednesday and Friday. Dal Chawal + Potato Wedges may appear up to three times.</span></div>
        <div className="skip-tools"><button className="text-button" onClick={() => setShowSkip(!showSkip)}><ChevronDown size={15}/> {showSkip ? 'Hide cook availability' : 'Cook unavailable? Skip a meal'}</button>{state.menu && <button className="text-button muted" onClick={clearWeek}>Clear menu</button>}</div>
        {showSkip && <div className="skip-panel"><p className="muted small">Select meals the cook will miss. These slots will be left empty when you generate the menu.</p>{DAYS.map(day => <div className="skip-day" key={day}><strong>{day}</strong>{MEALS.map(meal => <label key={meal}><input type="checkbox" checked={!!state.skipped?.[day]?.[meal]} onChange={() => toggleSkip(day,meal)}/>{meal}</label>)}</div>)}</div>}
        {!state.menu ? <div className="empty-state"><div className="empty-icon"><CalendarDays size={30}/></div><h3>Your week is waiting</h3><p>Generate a random menu using the household's approved dishes.</p><button className="primary" onClick={generate}><Shuffle size={16}/> Generate first menu</button></div> :
          <div className="week-grid">{DAYS.map((day,i) => <article className="day-card" key={day}><div className="day-title"><span className="day-number">{String(i+1).padStart(2,'0')}</span><h3>{day}</h3></div>{MEALS.map(meal => <div className="meal-slot" key={meal}><span className="meal-label">{meal}</span>{state.menu[day]?.[meal] ? <strong>{state.menu[day][meal].name}</strong> : <span className="no-meal">Skipped / not generated</span>}</div>)}</article>)}</div>}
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
        {state.history.length===0 ? <div className="empty-state"><div className="empty-icon"><History size={28}/></div><h3>No saved weeks yet</h3><p>Your previous menu will appear here when you generate a new one.</p></div> : [...state.history].reverse().map((entry,i)=><article className="history-card" key={i}><h3>Week saved · {entry.date}</h3><div className="history-grid">{DAYS.map(day=><div key={day}><strong>{day}</strong>{MEALS.map(meal=><p key={meal}><span>{meal}: </span>{entry.menu?.[day]?.[meal]?.name || 'Skipped'}</p>)}</div>)}</div></article>)}
      </section>}
    </main>
    <footer><span>Our Table</span><span>Made for the household · v1</span></footer>
  </div>;
}