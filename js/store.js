/* Rep-Eat — application store: state, business logic, persistence.
   Ported from the Rep-Eat design comp (DCLogic Component) to a plain store. */
(function () {
  'use strict';

  const STORAGE_KEY = 'repeat.state.v1';

  function seedState() {
    return {
      screen: 'onboarding', tab: 'home', obStep: 0, firstRun: true,
      authStatus: 'loading', user: null,
      profile: { name: 'Álex', disciplina: 'gimnasio', objetivo: 'volumen', peso: 78, pesoObjetivo: 82, prefs: ['omnivoro'], nutricion: true, nivel: 'intermedio', frecuencia: 4 },
      plan: 'free',
      activeIdx: 0, curReps: 8, curWeight: 82.5, setType: 'work',
      rest: { left: 0, running: false }, elapsed: 2712,
      toast: null,
      exercises: [
        { id: 'e1', name: 'Press banca lastrado', short: 'Press banca', group: 'Pecho', icon: 'dumbbell', disc: 'gimnasio', weight: 82.5, repMin: 6, repMax: 10, sets: [
          { type: 'warmup', target: 12, logged: 12 }, { type: 'work', target: 8, logged: 8 }, { type: 'work', target: 8, logged: null }, { type: 'work', target: 8, logged: null } ] },
        { id: 'e2', name: 'Dominadas lastradas', short: 'Dominadas', group: 'Espalda', icon: 'move-vertical', disc: 'calistenia', weight: 20, repMin: 5, repMax: 8, sets: [
          { type: 'warmup', target: 8, logged: null }, { type: 'work', target: 6, logged: null }, { type: 'work', target: 6, logged: null } ] },
        { id: 'e3', name: 'Fondos en paralelas', short: 'Fondos', group: 'Pecho', icon: 'chevrons-down', disc: 'calistenia', weight: 15, repMin: 8, repMax: 12, sets: [
          { type: 'work', target: 10, logged: null }, { type: 'work', target: 10, logged: null }, { type: 'work', target: 10, logged: null } ] },
        { id: 'e4', name: 'Press militar', short: 'Press militar', group: 'Hombro', icon: 'dumbbell', disc: 'gimnasio', weight: 45, repMin: 6, repMax: 10, sets: [
          { type: 'work', target: 8, logged: null }, { type: 'work', target: 8, logged: null }, { type: 'work', target: 8, logged: null } ] },
      ],
      detailIdx: 0, detailEx: null, prevScreen: 'home',
      libFilter: { disc: 'todos', group: 'todos' }, billing: 'annual', dietGenerated: true,
      nutri: {
        goals: { kcal: 2600, protein: 165, carbs: 280, fat: 78 },
        addSel: 'cena',
        meals: {
          desayuno: [ { n: 'Avena con leche', k: 420, p: 22, c: 58, f: 10, q: 88 }, { n: 'Plátano', k: 105, p: 1, c: 27, f: 0, q: 82 } ],
          comida: [ { n: 'Pechuga de pollo', k: 330, p: 62, c: 0, f: 8, q: 92 }, { n: 'Arroz integral', k: 340, p: 8, c: 72, f: 3, q: 80 } ],
          cena: [],
          snacks: [ { n: 'Yogur griego', k: 150, p: 15, c: 8, f: 5, q: 85 } ],
        },
        presets: [ { n: 'Salmón a la plancha', k: 280, p: 39, c: 0, f: 13, q: 94 }, { n: 'Batido de proteína', k: 180, p: 30, c: 6, f: 3, q: 78 }, { n: 'Ensalada mixta', k: 120, p: 4, c: 14, f: 6, q: 90 }, { n: 'Tortilla 3 huevos', k: 260, p: 20, c: 2, f: 19, q: 83 }, { n: 'Boniato asado', k: 180, p: 3, c: 41, f: 0, q: 88 }, { n: 'Frutos secos', k: 200, p: 6, c: 8, f: 17, q: 74 } ],
      },
      library: [
        { id: 'l1', name: 'Press banca lastrado', group: 'Pecho', disc: 'gimnasio', icon: 'dumbbell' },
        { id: 'l2', name: 'Dominadas lastradas', group: 'Espalda', disc: 'calistenia', icon: 'move-vertical' },
        { id: 'l3', name: 'Fondos en paralelas', group: 'Pecho', disc: 'calistenia', icon: 'chevrons-down' },
        { id: 'l4', name: 'Press militar', group: 'Hombro', disc: 'gimnasio', icon: 'dumbbell' },
        { id: 'l5', name: 'Sentadilla trasera', group: 'Pierna', disc: 'gimnasio', icon: 'dumbbell' },
        { id: 'l6', name: 'Remo con barra', group: 'Espalda', disc: 'gimnasio', icon: 'dumbbell' },
        { id: 'l7', name: 'Muscle-up', group: 'Espalda', disc: 'calistenia', icon: 'move-vertical' },
        { id: 'l8', name: 'Pistol squat', group: 'Pierna', disc: 'calistenia', icon: 'chevrons-down' },
        { id: 'l9', name: 'Curl de bíceps', group: 'Brazo', disc: 'gimnasio', icon: 'dumbbell' },
        { id: 'l10', name: 'Zancadas', group: 'Pierna', disc: 'gimnasio', icon: 'dumbbell' },
      ],
    };
  }

  let state = load() || seedState();
  const subs = [];
  let toastTimer = null;

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      // shallow-merge onto a fresh seed so new fields always exist
      const base = seedState();
      const merged = Object.assign({}, base, saved);
      merged.toast = null;
      merged.rest = { left: 0, running: false };
      return merged;
    } catch (e) { return null; }
  }

  function persist() {
    try {
      const copy = Object.assign({}, state);
      delete copy.toast; delete copy.authStatus; delete copy.user;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
    } catch (e) { /* storage full / private mode — ignore */ }
  }

  // debounce helper for chatty writes (steppers, routine edits)
  const timers = {};
  function debounce(key, fn, ms) {
    clearTimeout(timers[key]);
    timers[key] = setTimeout(fn, ms == null ? 600 : ms);
  }
  function sync() { return window.Sync; }
  function authed() { const S = window.Sync; return !!(S && S.available && S.getUserId()); }

  function notify() { subs.forEach(function (fn) { fn(state); }); }

  // setState(patch) or setState(fn -> patch|null). Returning null skips update.
  function setState(patch) {
    const next = typeof patch === 'function' ? patch(state) : patch;
    if (next == null) return;
    state = Object.assign({}, state, next);
    persist();
    notify();
  }

  function subscribe(fn) { subs.push(fn); }
  function getState() { return state; }
  function reset() { state = seedState(); persist(); notify(); }

  // ---------- auth / hydration ----------
  function setAuth(status, user) { setState({ authStatus: status, user: user || null }); }

  // merge server data (from Sync.loadUserData) into local state.
  // Tolerates a null / partial fragment (offline or failed load) by keeping
  // the local copy and routing a still-onboarding user to onboarding.
  function hydrate(frag) {
    frag = frag || {};
    setState(function (s) {
      const nutri = Object.assign({}, s.nutri);
      if (frag.nutriGoals) nutri.goals = frag.nutriGoals;
      if (frag.meals) nutri.meals = frag.meals;
      if (frag.presets && frag.presets.length) nutri.presets = frag.presets;
      const firstRun = (typeof frag.firstRun === 'boolean') ? frag.firstRun : s.firstRun;
      const patch = {
        authStatus: 'signedIn',
        profile: Object.assign({}, s.profile, frag.profile || {}),
        nutri: nutri,
        firstRun: firstRun,
        screen: firstRun ? 'onboarding' : 'home',
        tab: 'home', obStep: 0,
      };
      if (frag.plan) patch.plan = frag.plan;
      if (frag.exercises && frag.exercises.length) { patch.exercises = frag.exercises; patch.activeIdx = 0; }
      return patch;
    });
  }

  // wipe local state on sign-out so the next account starts clean
  function signOutReset() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    state = Object.assign(seedState(), { authStatus: 'signedOut', screen: 'auth' });
    notify();
  }

  // ---------- helpers ----------
  function fmtClock(s) { const m = Math.floor(s / 60), ss = s % 60; return m + ':' + String(ss).padStart(2, '0'); }
  function cur() { return state.exercises[state.activeIdx]; }
  function currentSetIdx(ex) { const i = ex.sets.findIndex(function (x) { return x.logged === null; }); return i < 0 ? ex.sets.length : i; }
  function totalSets() { return state.exercises.reduce(function (a, e) { return a + e.sets.length; }, 0); }
  function doneSets() { return state.exercises.reduce(function (a, e) { return a + e.sets.filter(function (s) { return s.logged !== null; }).length; }, 0); }

  // ---------- navigation ----------
  function nav(screen, tab) {
    // close out a workout session in the DB when leaving the session screen
    if (state.screen === 'session' && screen !== 'session' && authed()) sync().endSession(state.elapsed);
    setState({ screen: screen, tab: tab || state.tab, toast: null });
  }
  function setTab(v) {
    const map = { home: 'home', nutrition: 'nutrition', reports: 'reports', profile: 'profile' };
    nav(map[v] || 'home', v);
  }
  function showToast(msg) {
    setState({ toast: msg });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { setState({ toast: null }); }, 2400);
  }

  // ---------- nutrition ----------
  function setAddMeal(v) { setState(function (s) { return { nutri: Object.assign({}, s.nutri, { addSel: v }) }; }); }
  function addFood(food) {
    const sel = state.nutri.addSel;
    const item = Object.assign({}, food);
    setState(function (s) {
      const m = s.nutri.meals;
      const nm = Object.assign({}, m); nm[sel] = m[sel].concat([item]);
      return { nutri: Object.assign({}, s.nutri, { meals: nm }) };
    });
    showToast(item.n + ' añadido a ' + sel);
    if (authed()) {
      sync().addNutrition(sel, item).then(function (id) {
        if (!id) return;
        // attach the DB id to the item so it can be removed later
        setState(function (s) {
          const arr = (s.nutri.meals[sel] || []).map(function (x) { return x === item ? Object.assign({}, x, { entry_id: id }) : x; });
          const nm = Object.assign({}, s.nutri.meals); nm[sel] = arr;
          return { nutri: Object.assign({}, s.nutri, { meals: nm }) };
        });
      });
    }
  }
  function removeFood(meal, idx) {
    const removed = state.nutri.meals[meal] && state.nutri.meals[meal][idx];
    setState(function (s) {
      const arr = s.nutri.meals[meal].filter(function (_, i) { return i !== idx; });
      const nm = Object.assign({}, s.nutri.meals); nm[meal] = arr;
      return { nutri: Object.assign({}, s.nutri, { meals: nm }) };
    });
    if (authed() && removed && removed.entry_id) sync().removeNutrition(removed.entry_id);
  }

  // ---------- routine editing ----------
  function syncRoutine() { if (authed()) debounce('routine', function () { sync().saveRoutine(state.exercises); }, 700); }
  function moveEx(i, dir) {
    setState(function (s) {
      const a = s.exercises.slice(); const j = i + dir;
      if (j < 0 || j >= a.length) return null;
      const t = a[i]; a[i] = a[j]; a[j] = t;
      return { exercises: a };
    });
    syncRoutine();
  }
  function editRep(i, field, delta) {
    setState(function (s) {
      const a = s.exercises.map(function (e) { return Object.assign({}, e); });
      const e = a[i];
      if (field === 'weight') e.weight = Math.max(0, +(e.weight + delta).toFixed(1));
      else { e[field] = Math.max(1, e[field] + delta); if (e.repMin > e.repMax) e.repMax = e.repMin; }
      return { exercises: a };
    });
    syncRoutine();
  }
  function removeEx(i) { setState(function (s) { return { exercises: s.exercises.filter(function (_, k) { return k !== i; }) }; }); syncRoutine(); }
  function addExercise() {
    setState(function (s) {
      return { exercises: s.exercises.concat([{ id: 'e' + Date.now(), name: 'Nuevo ejercicio', short: 'Nuevo', group: 'General', icon: 'dumbbell', disc: s.profile.disciplina, weight: 20, repMin: 8, repMax: 12, sets: [{ type: 'work', target: 10, logged: null }, { type: 'work', target: 10, logged: null }, { type: 'work', target: 10, logged: null }] }]) };
    });
    showToast('Ejercicio añadido a la rutina');
    syncRoutine();
  }

  // ---------- library / detail ----------
  function setLibFilter(patch) { setState(function (s) { return { libFilter: Object.assign({}, s.libFilter, patch) }; }); }
  function openDetail(exObj) { setState(function (s) { return { detailEx: exObj, prevScreen: s.screen, screen: 'exerciseDetail' }; }); }

  // ---------- paywall ----------
  function setBilling(v) { setState({ billing: v }); }
  function choosePlan(p) {
    setState({ plan: p, screen: 'profile', tab: 'profile' });
    showToast(p === 'free' ? 'Plan Free activado' : 'Prueba de 7 días de ' + (p === 'pro' ? 'Pro' : 'Elite') + ' activa');
    saveProfile();
  }
  function toggleNutrition() { setState(function (s) { return { profile: Object.assign({}, s.profile, { nutricion: !s.profile.nutricion }) }; }); saveProfile(); }
  function saveProfile(immediate) {
    if (!authed()) return;
    if (immediate) sync().saveProfile(state);
    else debounce('profile', function () { sync().saveProfile(state); }, 600);
  }

  // ---------- session ----------
  function setActive(i) {
    const ex = state.exercises[i];
    const si = currentSetIdx(ex);
    const target = ex.sets[si] ? ex.sets[si].target : ex.repMax;
    setState({ activeIdx: i, curReps: target, curWeight: ex.weight, setType: ex.sets[si] ? ex.sets[si].type : 'work', rest: { left: 0, running: false } });
  }
  function incReps() { setState(function (s) { return { curReps: s.curReps + 1 }; }); }
  function decReps() { setState(function (s) { return { curReps: Math.max(0, s.curReps - 1) }; }); }
  function incWeight() { setState(function (s) { return { curWeight: +(s.curWeight + 2.5).toFixed(1) }; }); }
  function decWeight() { setState(function (s) { return { curWeight: Math.max(0, +(s.curWeight - 2.5).toFixed(1)) }; }); }
  function toggleSetType() { setState(function (s) { return { setType: s.setType === 'work' ? 'warmup' : 'work' }; }); }
  function skipRest() { setState({ rest: { left: 0, running: false } }); }

  function logSet() {
    const s = state;
    const exs = s.exercises.map(function (e) { return Object.assign({}, e, { sets: e.sets.map(function (x) { return Object.assign({}, x); }) }); });
    const ex = exs[s.activeIdx];
    let si = ex.sets.findIndex(function (x) { return x.logged === null; });
    if (si < 0) { ex.sets.push({ type: s.setType, target: ex.repMax, logged: null }); si = ex.sets.length - 1; }
    ex.sets[si].logged = s.curReps; ex.sets[si].type = s.setType; ex.weight = s.curWeight;
    const isWork = s.setType === 'work';
    // persist the logged set to the database (best-effort)
    if (authed()) {
      sync().logSet({ exercise: ex, setIndex: si, setType: s.setType, targetReps: ex.sets[si].target, loggedReps: s.curReps, weight: s.curWeight, routineName: 'Empuje · Día 2' });
    }
    let toast = null;
    if (isWork && s.curReps > ex.repMax) toast = 'Rango superado. Sube carga la próxima sesión.';
    else if (isWork && s.curReps >= ex.repMax) toast = 'Superaste tu marca.';
    let nextIdx = s.activeIdx;
    const nsi = ex.sets.findIndex(function (x) { return x.logged === null; });
    if (nsi < 0 && s.activeIdx < exs.length - 1) nextIdx = s.activeIdx + 1;
    const nextEx = exs[nextIdx];
    const nset = nextEx.sets.find(function (x) { return x.logged === null; });
    setState({ exercises: exs, activeIdx: nextIdx, curReps: nset ? nset.target : s.curReps, curWeight: nextEx.weight, setType: nset ? nset.type : 'work', rest: { left: isWork ? 120 : 60, running: true } });
    if (toast) showToast(toast);
  }

  // ---------- onboarding ----------
  function obNext() {
    if (state.obStep >= 4) { setState({ screen: 'home', tab: 'home', firstRun: false }); saveProfile(true); }
    else setState(function (s) { return { obStep: s.obStep + 1 }; });
  }
  function obBack() { setState(function (s) { return { obStep: Math.max(0, s.obStep - 1) }; }); }
  function setProfile(patch) { setState(function (s) { return { profile: Object.assign({}, s.profile, patch) }; }); saveProfile(); }
  function togglePref(p) {
    setState(function (s) {
      const has = s.profile.prefs.includes(p);
      const prefs = has ? s.profile.prefs.filter(function (x) { return x !== p; }) : s.profile.prefs.concat([p]);
      return { profile: Object.assign({}, s.profile, { prefs: prefs }) };
    });
    saveProfile();
  }

  // ---------- clock tick (rest countdown + session elapsed) ----------
  setInterval(function () {
    const s = state;
    let patch = null;
    if (s.rest.running && s.rest.left > 0) {
      const left = s.rest.left - 1;
      patch = { rest: { left: left, running: left > 0 } };
    }
    if (s.screen === 'session') {
      patch = Object.assign({}, patch, { elapsed: (patch && patch.elapsed != null ? patch.elapsed : s.elapsed) + 1 });
    }
    if (patch) setState(patch);
  }, 1000);

  window.Store = {
    getState: getState, setState: setState, subscribe: subscribe, reset: reset,
    setAuth: setAuth, hydrate: hydrate, signOutReset: signOutReset,
    fmtClock: fmtClock, cur: cur, currentSetIdx: currentSetIdx, totalSets: totalSets, doneSets: doneSets,
    nav: nav, setTab: setTab, showToast: showToast,
    setAddMeal: setAddMeal, addFood: addFood, removeFood: removeFood,
    moveEx: moveEx, editRep: editRep, removeEx: removeEx, addExercise: addExercise,
    setLibFilter: setLibFilter, openDetail: openDetail,
    setBilling: setBilling, choosePlan: choosePlan, toggleNutrition: toggleNutrition,
    setActive: setActive, incReps: incReps, decReps: decReps, incWeight: incWeight, decWeight: decWeight,
    toggleSetType: toggleSetType, skipRest: skipRest, logSet: logSet,
    obNext: obNext, obBack: obBack, setProfile: setProfile, togglePref: togglePref
  };
})();
