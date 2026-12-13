import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShoppingBasket, CalendarDays, Utensils, History, Plus, Trash2, Shuffle, Check, ChevronDown, Leaf, Cloud, AlertCircle } from 'lucide-react';
import { GROCERIES, DISHES } from './data.js';
import { supabase } from './supabase.js';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MEALS = ['Breakfast', 'Lunch', 'Dinner'];
const STORE_KEY = 'household-menu-v1';

const PANTRY_INGREDIENTS = new Set([
  'Potato',
  'Onion',
  'Tomato',
  'Ginger',
  'Garlic',
  'Lemon',
  'Green chilli',
  'Rice',
  'Wheat flour (Atta)'
]);

function normalizeState(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    ...source,
    groceries: Array.isArray(source.groceries) ? source.groceries.filter(item => !PANTRY_INGREDIENTS.has(item)) : [],
    menu: source.menu && typeof source.menu === 'object' ? source.menu : null,
    history: Array.isArray(source.history) ? source.history : [],
    skipped: source.skipped && typeof source.skipped === 'object' && !Array.isArray(source.skipped) ? source.skipped : {},
    customGroceries: Array.isArray(source.customGroceries) ? source.customGroceries.filter(item => !PANTRY_INGREDIENTS.has(item)) : [],
    leftoverCandidates: Array.isArray(source.leftoverCandidates) ? source.leftoverCandidates.filter(item => !PANTRY_INGREDIENTS.has(item)) : [],
    customDishes: Array.isArray(source.customDishes) ? source.customDishes : [],
    menuGroceries: Array.isArray(source.menuGroceries) ? source.menuGroceries : [],
    menuSkipped: source.menuSkipped && typeof source.menuSkipped === 'object' ? source.menuSkipped : {}
  };
}
function readState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return normalizeState(JSON.parse(raw));
  } catch {}
  return normalizeState({});
}
function pickRandom(list) {
  if (!list.length) return null;
  return list[Math.floor(Math.random() * list.length)];
}
function shuffleList(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
// Core ingredients determine whether a dish can be made from the selected groceries.
// Vermicelli is the defining ingredient for both vermicelli dishes; add-ons are optional.
function baseCoreGroceries(dish) {
  const n = dish.name.toLowerCase();
  if (n.includes('vermicelli upma')) return ['Vermicelli (Seviyan)'];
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
  if (/aloo gobi/.test(n)) return ['Cauliflower'];
  if (/cabbage potato/.test(n)) return ['Cabbage'];
  if (/aloo matar/.test(n)) return ['Green peas'];
  if (/aloo (capsicum|shimla mirch)/.test(n)) return ['Capsicum'];
  if (/aloo methi|methi aloo/.test(n)) return ['Fenugreek leaves (Methi)'];
  if (/aloo palak|palak aloo|spinach aloo/.test(n)) return ['Spinach'];
  if (/aloo beans|beans aloo/.test(n)) return ['French beans'];
  if (/aloo baingan|baingan aloo/.test(n)) return ['Brinjal – Large'];
  if (/gawar/.test(n)) return ['Cluster beans (Gawar)'];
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

function coreGroceries(dish) {
  const required = baseCoreGroceries(dish);
  const name = dish.name.toLowerCase();
  const allRequired = dish.category !== 'Breakfast' && name.includes('dal') && !name.includes('dal chawal')
    ? [...required, 'Rice']
    : required;
  // Pantry ingredients are always available and never need weekly selection.
  return [...new Set(allRequired)].filter(item => !PANTRY_INGREDIENTS.has(item));
}

const PERISHABLE_LEAFY = ['Spinach', 'Fenugreek leaves (Methi)', 'Dill leaves (Shepu)', 'Amaranth leaves'];
// Groceries expected to be used within the week. Dry pulses, dals, grains and shelf-stable staples are optional.
const PERISHABLE_INGREDIENTS = new Set([
  ...GROCERIES.filter(item => item.category === 'Vegetables').map(item => item.name),
  'Paneer', 'Eggs', 'Cheese', 'Cream', 'Butter', 'Curd (plain yogurt)',
  'Bread', 'Dosa batter', 'Mixed sprouts'
]);
const NON_CARRY_FORWARD = PERISHABLE_INGREDIENTS;
const PRIORITY_DAIRY_INGREDIENTS = new Set(['Paneer', 'Eggs', 'Cheese', 'Cream', 'Butter', 'Curd (plain yogurt)']);
const PRIORITY_GREEN_INGREDIENTS = new Set([
  'Spinach', 'Fenugreek leaves (Methi)', 'Dill leaves (Shepu)', 'Amaranth leaves',
  'Coriander leaves', 'Green peas', 'French beans', 'Broad beans (Papdi)',
  'Cluster beans (Gawar)', 'Ladyfinger (Bhindi)', 'Broccoli', 'Capsicum'
]);
const MAX_PULSE_DISHES_PER_WEEK = 3;
const SOAK_REQUIRED_PULSES = new Set([
  'Kala chana', 'Kabuli chana', 'Haricot beans', 'Rajma',
  'Lobia (Black-eyed peas)', 'White peas', 'Moth beans (Matki)',
  'Chana – whole brown', 'Whole green moong'
]);
function soakReminder(dish, meal) {
  const pulse = baseCoreGroceries(dish).find(item => SOAK_REQUIRED_PULSES.has(item));
  if (!pulse || !['Lunch', 'Dinner'].includes(meal)) return '';
  return meal === 'Lunch'
    ? 'Soak overnight (the previous night)'
    : 'Soak in the morning';
}
function dishFamily(dish) {
  const n = dish.name.toLowerCase();
  const rules = [
    [/sandwich/,'sandwich'],[/poha/,'poha'],[/upma/,'upma'],[/dosa|uttapam/,'dosa-batter'],
    [/chilla/,'chilla'],[/paratha/,'paratha'],[/thepla/,'thepla'],[/sabudana/,'sabudana'],
    [/omelette/,'egg-breakfast'],[/^egg /,'egg-main'],[/dal chawal/,'dal-chawal'],
    [/pulao/,'pulao'],[/khichdi/,'khichdi'],[/paneer/,'paneer'],[/soya/,'soya'],
    [/green moong/,'green-moong'],[/dal palak|toor dal|dal fry/,'toor-dal'],
    [/moong dal/,'moong-dal'],[/masoor dal/,'masoor-dal'],[/chana dal/,'chana-dal'],
    [/mixed dal/,'panchmel-dal'],[/dal makhani/,'dal-makhani'],
    [/bharta/,'baingan-bharta'],[/aloo (gobi)|gobi aloo/,'cauliflower-sabzi'],
    [/aloo matar/,'peas-sabzi'],[/aloo (capsicum|shimla mirch)/,'capsicum-sabzi'],
    [/aloo methi|methi aloo/,'methi-sabzi'],[/aloo palak|palak aloo|spinach aloo/,'spinach-based'],
    [/aloo beans|beans aloo/,'french-beans-sabzi'],[/aloo baingan|baingan aloo|baingan masala|bharwa baingan/,'baingan-sabzi'],
    [/aloo rassa/,'potato-rassa'],[/gawar/,'gawar-sabzi'],[/bhindi/,'bhindi'],[/cabbage/,'cabbage'],
    [/lauki/,'lauki'],[/turai/,'turai'],[/methi/,'methi-sabzi'],[/palak|spinach/,'spinach-based'],
    [/gobi/,'cauliflower-sabzi'],[/capsicum/,'capsicum-sabzi'],[/matki/,'matki'],[/moong usal/,'moong-usal'],
    [/sprouts/,'sprouts'],[/kala chana/,'kala-chana'],[/chole|chana masala/,'chole'],[/rajma/,'rajma'],
    [/lobia/,'lobia'],[/white peas/,'white-peas'],[/haricot/,'haricot'],
    [/jeera rice|masala rice|tomato rice/,'rice-with-dal']
  ];
  return rules.find(([pattern])=>pattern.test(n))?.[1]||dish.name;
}

const DAL_GROCERIES=['Toor dal','Moong dal','Masoor dal','Chana dal','Urad dal','Whole masoor','Panchmel mix dal'];
const RICE_NEEDS_DAL=['Jeera Rice','Masala Rice','Tomato Rice'];
function isAlooDish(dish) {
  return /aloo|potato/i.test(dish.name) || baseCoreGroceries(dish).includes('Potato');
}
function isPulseDish(dish) {
  const family = dishFamily(dish);
  const pulseFamilies = ['lobia','rajma','kala-chana','chole','white-peas','haricot','matki','moong-usal','green-moong','sprouts'];
  return pulseFamilies.includes(family) ||
    dish.category === 'Dinner – Dal and pulses' ||
    /dal|chana|usal|sprouts|moong|rajma|lobia|white peas|haricot|matki|soya chunk curry/i.test(dish.name);
}
// Each selected core grocery is allocated to one dish only; every selected core grocery with an approved recipe must be used during the week.
async function makeMenu(state, onProgress = () => {}) {
  const selected=new Set(state.groceries||[]);
  const leafy=PERISHABLE_LEAFY.filter(x=>selected.has(x));
  const wantsEggs=selected.has('Eggs');
  // Only ingredients used as core requirements by approved/custom recipes are allocated.
  // Optional garnishes and pantry staples are not treated as separate portions.
  const slots=[];
  for(const day of DAYS)for(const meal of MEALS)if(!state.skipped?.[day]?.[meal])slots.push({day,meal});
  const dishes=[...DISHES,...(state.customDishes||[])];
  const allocationIngredients = dish => {
    const ingredients = coreGroceries(dish);
    if (dish.riceDalCombo || RICE_NEEDS_DAL.includes(dish.name)) {
      const accompanyingDal = DAL_GROCERIES.find(item => selected.has(item));
      if (accompanyingDal) ingredients.push(accompanyingDal);
    }
    return [...new Set(ingredients)];
  };
  // Allocate each selected ingredient that is a core requirement in the recipe database.
  const requiredIngredients = new Set(
    dishes.flatMap(coreGroceries).filter(item => selected.has(item) && PERISHABLE_INGREDIENTS.has(item))
  );
  const candidatesFor=slot=>{
    const cats=slot.meal==='Breakfast'?['Breakfast']:slot.meal==='Lunch'?['Lunch – Vegetable dishes','Lunch – Paneer and protein','Lunch – Rice dishes']:['Dinner – Vegetable dishes','Dinner – Dal and pulses','Dinner – Paneer and special dishes','Dinner – Rice and special dinners'];
    return dishes.filter(d=>{
      if(!cats.includes(d.category)||(slot.meal==='Lunch'&&d.watery))return false;
      if(!coreGroceries(d).every(x=>selected.has(x)))return false;
      if(RICE_NEEDS_DAL.includes(d.name)&&!DAL_GROCERIES.some(x=>selected.has(x)))return false;
      return true;
    }).map(d=>{
      if(RICE_NEEDS_DAL.includes(d.name))return {...d,name:d.name+' + Dal',riceDalCombo:true};
      if(d.category!=='Breakfast'&&d.name.toLowerCase().includes('dal')&&!d.name.toLowerCase().includes('dal chawal'))return {...d,name:d.name+' + Rice',dalRiceCombo:true};
      return d;
    });
  };
  if (!slots.length) {
    return {error:{
      title:'No meals are available to plan',
      details:['Every meal is marked as skipped. Unskip at least one meal before generating the menu.']
    }};
  }

  const all=slots.map(slot=>({...slot,options:candidatesFor(slot)}));
  const emptySlots=all.filter(slot=>!slot.options.length);
  if(emptySlots.length){
    const explainSlot=slot=>{
      const cats=slot.meal==='Breakfast'?['Breakfast']:slot.meal==='Lunch'?['Lunch – Vegetable dishes','Lunch – Paneer and protein','Lunch – Rice dishes']:['Dinner – Vegetable dishes','Dinner – Dal and pulses','Dinner – Paneer and special dishes','Dinner – Rice and special dinners'];
      const possible=dishes.filter(d=>
        cats.includes(d.category) &&
        !(slot.meal==='Lunch'&&d.watery) &&
        (!d.egg || (wantsEggs&&['Wednesday','Friday'].includes(slot.day)))
      );
      if(!possible.length){
        return slot.meal==='Lunch'
          ? `${slot.day} Lunch: no suitable approved non-watery lunch dish is available for this slot.`
          : `${slot.day} ${slot.meal}: no approved dish is available for this meal category.`;
      }
      const suggestions=possible.map(d=>{
        const missing=coreGroceries(d).filter(item=>!selected.has(item));
        if(RICE_NEEDS_DAL.includes(d.name)&&!DAL_GROCERIES.some(item=>selected.has(item))) missing.push('one dal variety');
        return {name:d.name,missing:[...new Set(missing)]};
      }).sort((a,b)=>a.missing.length-b.missing.length);
      const closest=suggestions.filter(option=>option.missing.length>0).slice(0,2);
      if(!closest.length){
        return `${slot.day} ${slot.meal}: the selected dishes conflict with another weekly rule.`;
      }
      return `${slot.day} ${slot.meal}: ${closest.map(option=>`${option.name} needs ${option.missing.join(' + ')}`).join('; ')}.`;
    };
    const details=emptySlots.slice(0,5).map(explainSlot);
    if(emptySlots.length>5) details.push(`And ${emptySlots.length-5} more meal slot(s) have no eligible dishes.`);
    details.push('Select the missing core groceries above or mark unavailable meals as skipped, then try again.');
    return {error:{title:'Some meal slots have no eligible dishes',details}};
  }

  const isDalRiceDish = dish => Boolean(dish.dalRiceCombo || dish.riceDalCombo || /^Dal Chawal/i.test(dish.name));
  const MAX_DAL_RICE_MEALS_PER_WEEK = 2;
  function getValidOptions(slot,names,families,usedIngredients,potatoDays,wedges,dalRiceDays,pulseMeals) {
    const dayIndex=DAYS.indexOf(slot.day);
    return slot.options.filter(d=>{
      const special=d.name.startsWith('Dal Chawal + Potato Wedges');
      const aloo=isAlooDish(d);
      const alooConflict=aloo&&[...potatoDays].some(previousDay=>Math.abs(previousDay-dayIndex)<=1);
      const ingredients=allocationIngredients(d);
      const familyKey=['lobia','rajma','kala-chana','chole','white-peas','haricot','matki','moong-usal','green-moong','sprouts'].includes(dishFamily(d)) ? dishFamily(d) : null;
      const dalRice=isDalRiceDish(d) && !special;
      const dalRiceConflict=dalRice&&([...dalRiceDays].some(previousDay=>Math.abs(previousDay-dayIndex)<=1)||dalRiceDays.size>=MAX_DAL_RICE_MEALS_PER_WEEK);
      const pulseDish=isPulseDish(d);
      return !(pulseDish && pulseMeals>=MAX_PULSE_DISHES_PER_WEEK) && !dalRiceConflict && (!familyKey || !families.has(familyKey)) && (special?wedges<3:!names.has(d.name)) &&
        !ingredients.some(item=>PERISHABLE_INGREDIENTS.has(item)&&usedIngredients.has(item)) &&
        (!RICE_NEEDS_DAL.includes(d.name.replace(' + Dal','')) || ingredients.some(item=>DAL_GROCERIES.includes(item))) &&
        !alooConflict;
    });
  }

  // Use bounded randomized construction rather than deep backtracking through
  // hundreds of thousands of combinations. Each restart builds one complete menu
  // greedily, prioritising scarce ingredients and the tightest meal slot.
  const MAX_MENU_ATTEMPTS=80;
  let chosen=null;
  let visits=0;
  for(let attempt=0;attempt<MAX_MENU_ATTEMPTS && !chosen;attempt++){
    const trial=[];
    const remaining=[...all];
    const names=new Set();
    const families=new Set();
    const usedIngredients=new Set();
    const potatoDays=new Set();
    const dalRiceDays=new Set();
    let wedges=0;
    let pulseMeals=0;
    let failed=false;

    while(remaining.length){
      visits++;
      if(visits===1 || visits%10===0){
        onProgress({checked:visits,limit:MAX_MENU_ATTEMPTS*all.length});
        await new Promise(resolve=>setTimeout(resolve,0));
      }
      let nextIndex=-1;
      let nextOptions=null;
      const ingredientCoverage=new Map();
      for(let index=0;index<remaining.length;index++){
        const options=getValidOptions(remaining[index],names,families,usedIngredients,potatoDays,wedges,dalRiceDays,pulseMeals);
        if(!options.length){failed=true;break;}
        if(nextOptions===null || options.length<nextOptions.length){
          nextIndex=index;
          nextOptions=options;
        }
        for(const dish of options){
          for(const ingredient of allocationIngredients(dish)){
            if(requiredIngredients.has(ingredient)&&!usedIngredients.has(ingredient)){
              ingredientCoverage.set(ingredient,(ingredientCoverage.get(ingredient)||0)+1);
            }
          }
        }
      }
      if(failed)break;
      if([...requiredIngredients].some(item=>!usedIngredients.has(item)&&!ingredientCoverage.has(item))){
        failed=true;
        break;
      }

      const slot=remaining.splice(nextIndex,1)[0];
      const scored=shuffleList(nextOptions).map(d=>{
        const ingredients=allocationIngredients(d);
        const rarity=ingredients.reduce((score,item)=>{
          if(!requiredIngredients.has(item)||usedIngredients.has(item))return score;
          return score+1/(ingredientCoverage.get(item)||1);
        },0);
        const greenScore=ingredients.reduce((score,item)=>score+(selected.has(item)&&PRIORITY_GREEN_INGREDIENTS.has(item)&&!usedIngredients.has(item)?18:0),0);
        const dairyScore=ingredients.reduce((score,item)=>score+(selected.has(item)&&PRIORITY_DAIRY_INGREDIENTS.has(item)&&!usedIngredients.has(item)?22:0),0);
        const leafyScore=ingredients.reduce((score,item)=>score+(leafy.includes(item)&&!usedIngredients.has(item)?10:0),0);
        const eggScore=d.egg&&wantsEggs&&!usedIngredients.has('Eggs')?100:0;
        const pulseDish=isPulseDish(d);
        const pulsePenalty=pulseDish?12:0;
        return {dish:d,score:rarity+greenScore+dairyScore+leafyScore+eggScore-pulsePenalty+Math.random()*0.35};
      }).sort((a,b)=>b.score-a.score);
      // Randomly choose among the strongest few candidates to keep reshuffling varied.
      const pool=scored.slice(0,Math.min(3,scored.length));
      const selectedDish=pool[Math.floor(Math.random()*pool.length)].dish;
      const special=selectedDish.name.startsWith('Dal Chawal + Potato Wedges');
      const ingredients=allocationIngredients(selectedDish);
      ingredients.forEach(item=>{if(PERISHABLE_INGREDIENTS.has(item))usedIngredients.add(item);});
      names.add(selectedDish.name);
      const familyKey=['lobia','rajma','kala-chana','chole','white-peas','haricot','matki','moong-usal','green-moong','sprouts'].includes(dishFamily(selectedDish)) ? dishFamily(selectedDish) : null;
      if(familyKey)families.add(familyKey);
      if(isAlooDish(selectedDish))potatoDays.add(DAYS.indexOf(slot.day));
      if(isDalRiceDish(selectedDish)&&!special)dalRiceDays.add(DAYS.indexOf(slot.day));
      if(special)wedges++;
      const selectedFamily=dishFamily(selectedDish);
      if(['lobia','rajma','kala-chana','chole','white-peas','haricot','matki','moong-usal','green-moong','sprouts'].includes(selectedFamily) || /dal|chana|beans|usal|sprouts|moong|rajma|lobia|peas curry/i.test(selectedDish.name))pulseMeals++;
      trial.push({...slot,dish:selectedDish});
    }
    if(!failed && !remaining.length && [...requiredIngredients].every(item=>usedIngredients.has(item))){
      chosen=trial;
    }
  }
  if(!chosen){
    const details=['The generator tried a limited number of quick menu builds but could not fit all selected perishables while respecting ingredient and spacing rules. Try reshuffling, skipping fewer meals, or selecting fewer perishables.'];
    return {error:{title:'Could not build a complete menu with these rules',details}};
  }
  const menu=Object.fromEntries(DAYS.map(day=>[day,Object.fromEntries(MEALS.map(meal=>[meal,null]))]));
  chosen.forEach(({day,meal,dish})=>menu[day][meal]=dish.egg?{...dish,eggCount:12}:dish);
  return {menu};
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
  const [cloudLoadError, setCloudLoadError] = useState('');
  const [cloudRetry, setCloudRetry] = useState(0);
  const [generationError, setGenerationError] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState({checked:0,limit:1440});
  const lastGroceryChangeAt = useRef(0);
  useEffect(() => {
    let active = true;
    let channel = null;

    async function loadSharedState() {
      if (!supabase) {
        setCloudReady(true);
        return;
      }

      setCloudReady(false);
      setCloudLoadError('');
      setNotice('Connecting to shared household data…');

      const { data, error } = await supabase.from('household_state').select('payload').eq('id', 'main').maybeSingle();
      if (!active) return;

      // Never enable cloud writes until the existing shared state has been read.
      if (error) {
        setCloudLoadError(error.message || 'The shared data could not be read.');
        setNotice('Cloud read failed — saving is disabled');
        return;
      }

      if (data?.payload && Object.keys(data.payload).length) {
        setState(normalizeState(data.payload));
      }
      setNotice('Shared cloud data connected');
      setCloudReady(true);

      // Start live updates only after the initial read has succeeded.
      channel = supabase.channel('household-menu-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'household_state', filter: 'id=eq.main' }, payload => {
          if (payload.new?.payload) {
            if (Date.now() - lastGroceryChangeAt.current < 1800) return;
            const incoming = normalizeState(payload.new.payload);
            setState(current => JSON.stringify(current) === JSON.stringify(incoming) ? current : incoming);
            setNotice('Updated from another device');
          }
        })
        .subscribe(status => {
          if (active && (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT')) {
            setNotice('Shared data loaded · live updates unavailable');
          }
        });
    }

    loadSharedState();
    return () => {
      active = false;
      if (channel) supabase?.removeChannel(channel);
    };
  }, [cloudRetry]);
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
    setGenerationError(null);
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
  async function generate() {
    setGenerationError(null);
    if (!state.groceries?.length) {
      setGenerationError({
        title: 'Select groceries before generating a menu',
        details: ['Open the Groceries tab and select the core ingredients you have bought.']
      });
      return;
    }
    setIsGenerating(true);
    setGenerationProgress({checked:0,limit:1440});
    let result;
    try {
      result = await makeMenu(state, setGenerationProgress);
    } catch (error) {
      setGenerationError({title:'Menu generation failed',details:[error?.message || 'An unexpected error occurred. Please try again.']});
      setNotice('Menu generation failed');
      setIsGenerating(false);
      return;
    }
    setIsGenerating(false);
    if (result.error) {
      setGenerationError(result.error);
      setNotice('Menu generation needs attention');
      return;
    }
    const entry = state.menu ? [...state.history, { date: dateLabel(), menu: state.menu }] : state.history;
    setState(s => ({ ...s, menu: result.menu, menuGroceries: [...(s.groceries || [])], menuSkipped: s.skipped || {}, history: entry, leftoverCandidates: (s.groceries || []).filter(name => !NON_CARRY_FORWARD.has(name)), groceries: [], skipped: {} }));
    setNotice('New menu generated · selected groceries and cook skips cleared');
    setTab('Menu');
  }
  async function reshuffle() {
    const groceries = state.menuGroceries || [];
    if (!state.menu || !groceries.length) {
      setGenerationError({title:'This menu cannot be reshuffled',details:['Generate a new menu after selecting groceries to enable reshuffling.']});
      return;
    }
    setGenerationError(null);
    setIsGenerating(true);
    setGenerationProgress({checked:0,limit:1440});
    let result;
    try {
      result = await makeMenu({...state, groceries, skipped:state.menuSkipped || {}}, setGenerationProgress);
    } catch (error) {
      setGenerationError({title:'Menu reshuffling failed',details:[error?.message || 'An unexpected error occurred. Please try again.']});
      setNotice('Menu reshuffling failed');
      setIsGenerating(false);
      return;
    }
    setIsGenerating(false);
    if (result.error) {
      setGenerationError(result.error);
      setNotice('Menu reshuffling needs attention');
      return;
    }
    setState(s => ({...s, menu:result.menu}));
    setNotice('Menu reshuffled · grocery list unchanged');
  }
  function toggleSkip(day, meal) {
    setGenerationError(null);
    setState(s => ({ ...s, skipped: { ...s.skipped, [day]: { ...s.skipped?.[day], [meal]: !s.skipped?.[day]?.[meal] } } }));
  }
  function clearWeek() {
    if (!confirm('Clear the current menu?')) return;
    setState(s => ({ ...s, menu: null }));
  }

  if (!cloudReady) return <div className="loading-screen"><div className="loading-card">
    {cloudLoadError ? <>
      <div className="loading-error-icon"><AlertCircle size={24}/></div>
      <h2>Couldn't load shared data</h2>
      <p>The household menu could not be read from the cloud. To protect everyone's menu, editing and cloud saving are paused until the connection succeeds.</p>
      <p className="loading-error-detail">{cloudLoadError}</p>
      <button className="primary retry-button" onClick={() => setCloudRetry(value => value + 1)}>Retry connection</button>
    </> : <>
      <div className="loading-spinner"/>
      <h2>Loading household menu</h2>
      <p>Connecting to shared data. Please wait…</p>
    </>}
  </div></div>;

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
        <div className="section-head"><div><p className="eyebrow">MONDAY — SATURDAY</p><h2>Weekly menu</h2><p className="muted">18 meal slots · no repeated exact dishes</p></div><div className="menu-actions">{state.menu && state.menuGroceries?.length > 0 && <button className="secondary-action" onClick={reshuffle} disabled={isGenerating}>{isGenerating ? 'Reshuffling…' : <><Shuffle size={15}/> Reshuffle menu</>}</button>}<button className="primary" onClick={generate} disabled={isGenerating}>{isGenerating ? 'Creating menu…' : <><Shuffle size={16}/> Generate menu</>}</button></div></div>
        {isGenerating && <div className="generation-progress" role="status" aria-live="polite">
          <div className="generation-progress-title"><strong>Creating your weekly menu</strong><span>{generationProgress.checked.toLocaleString('en-IN')} menu steps checked</span></div>
          <div className="generation-progress-track"><div className="generation-progress-fill" style={{width:(Math.min(100,(generationProgress.checked/generationProgress.limit)*100))+'%'}}/></div>
          <p>Trying a small number of quick menu builds…</p>
        </div>}
        {generationError && <div className="generation-error" role="alert">
          <div className="generation-error-head"><AlertCircle size={18}/><strong>{generationError.title}</strong><button onClick={() => setGenerationError(null)} aria-label="Dismiss error">Dismiss</button></div>
          <ul>{generationError.details.map((detail, index) => <li key={index}>{detail}</li>)}</ul>
        </div>}
        <div className="rule-note"><AlertCircle size={17}/><span>Selected dairy and green vegetables are prioritised, and selected perishables with an approved recipe are used once during the week. Pulse-based dishes are limited to three per week; other shelf-stable groceries can be reused or carried forward. Egg dishes can be scheduled on any day. Regular dal-and-rice meals are limited to two per week and are not scheduled on consecutive days. Dal Chawal + Potato Wedges is separate and may appear up to three times. Potato dishes retain their spacing rule.</span></div>
        <div className="skip-tools"><button className="text-button" onClick={() => setShowSkip(!showSkip)}><ChevronDown size={15}/> {showSkip ? 'Hide cook availability' : 'Cook unavailable? Skip a meal'}</button>{state.menu && <button className="text-button muted" onClick={clearWeek}>Clear menu</button>}</div>
        {showSkip && <div className="skip-panel"><p className="muted small">Select meals the cook will miss. These slots will be left empty when you generate the menu.</p>{DAYS.map(day => <div className="skip-day" key={day}><strong>{day}</strong>{MEALS.map(meal => <label key={meal}><input type="checkbox" checked={!!state.skipped?.[day]?.[meal]} onChange={() => toggleSkip(day,meal)}/>{meal}</label>)}</div>)}</div>}
        {!state.menu ? <div className="empty-state"><div className="empty-icon"><CalendarDays size={30}/></div><h3>Your week is waiting</h3><p>Generate a random menu using the household's approved dishes.</p><button className="primary" onClick={generate} disabled={isGenerating}>{isGenerating ? 'Creating menu…' : <><Shuffle size={16}/> Generate first menu</>}</button></div> :
          <div className="week-grid">{DAYS.map((day,i) => <article className="day-card" key={day}><div className="day-title"><span className="day-number">{String(i+1).padStart(2,'0')}</span><h3>{day}</h3></div>{MEALS.map(meal => <div className="meal-slot" key={meal}><span className="meal-label">{meal}</span>{state.menu[day]?.[meal] ? <><strong>{state.menu[day][meal].name}{state.menu[day][meal].eggCount ? ` · ${state.menu[day][meal].eggCount} eggs` : ""}</strong>{soakReminder(state.menu[day][meal],meal) && <small className="soak-note">{soakReminder(state.menu[day][meal],meal)}</small>}</> : <span className="no-meal">Skipped / not generated</span>}</div>)}</article>)}</div>}
      </section>}

      {tab === 'Groceries' && <section className="content">
        <div className="section-head"><div><p className="eyebrow">WEEKLY SHOPPING</p><h2>Grocery list</h2><p className="muted">{chosen.size} selected · reselect any unused items next week</p></div></div>
        <div className="add-row"><input value={newItem} onChange={e=>setNewItem(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addGrocery()} placeholder="Add an occasional grocery item"/><button className="icon-button" onClick={addGrocery}><Plus size={18}/></button></div>
        {state.leftoverCandidates.length > 0 && <div className="leftover-box"><div className="leftover-head"><div><h3>End-of-week leftovers</h3><p className="muted small">Review this after the week is over. Carry forward only groceries that are still available for next week's menu. Eggs and leafy vegetables are excluded.</p></div><div className="leftover-actions"><button className="text-button" onClick={()=>setState(s=>({...s,groceries:[...new Set([...(s.groceries||[]),...s.leftoverCandidates])]}))}>Select all</button><button className="text-button" onClick={()=>setState(s=>({...s,leftoverCandidates:[],groceries:s.groceries.filter(name=>!s.leftoverCandidates.includes(name))}))}>Clear</button></div></div><div className="leftover-list">{state.leftoverCandidates.map(name=><div className="leftover-item" key={name}><span>{name}</span><div><button className={chosen.has(name)?'leftover-added':'leftover-add'} onClick={()=>{if(!chosen.has(name))toggleGrocery(name);}}>{chosen.has(name)?'Added for next week':'Carry forward'}</button><button className="leftover-remove" onClick={()=>setState(s=>({...s,leftoverCandidates:s.leftoverCandidates.filter(x=>x!==name),groceries:s.groceries.filter(x=>x!==name)}))}>Not left</button></div></div>)}</div></div>}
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