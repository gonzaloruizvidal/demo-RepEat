/* Rep-Eat — Supabase auth + data sync layer.
   Maps the app's local state shape to the normalized database schema.
   Every network call is guarded: a sync failure never breaks the UI, it just
   falls back to the local (localStorage) copy so the PWA keeps working offline. */
(function () {
  'use strict';

  const cfg = window.REPEAT_CONFIG || {};
  const hasClient = !!(window.supabase && cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
  const client = hasClient
    ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
        // detectSessionInUrl lets supabase-js complete the OAuth redirect (Google).
        // 'implicit' returns the tokens in the URL hash (no PKCE code-verifier to
        // persist across the redirect) — more robust for a static PWA on Safari.
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' },
      })
    : null;

  let userId = null;
  let routineId = null;
  let sessionId = null;

  const DEFAULT_ROUTINE = [
    { slug: 'press-banca-lastrado', weight: 82.5, repMin: 6, repMax: 10, sets: 4 },
    { slug: 'dominadas-lastradas', weight: 20, repMin: 5, repMax: 8, sets: 3 },
    { slug: 'fondos-en-paralelas', weight: 15, repMin: 8, repMax: 12, sets: 3 },
    { slug: 'press-militar', weight: 45, repMin: 6, repMax: 10, sets: 3 },
  ];

  function today() { return new Date().toISOString().slice(0, 10); }
  function shortName(name) { return String(name || '').split(/\s+/).slice(0, 2).join(' '); }
  function buildSets(n, target) {
    const out = [];
    for (let i = 0; i < Math.max(1, n); i++) out.push({ type: 'work', target: target, logged: null });
    return out;
  }
  function num(v, d) { const n = Number(v); return isNaN(n) ? d : n; }

  // ---------- app <-> db profile mapping ----------
  function profileToState(p) {
    return {
      profile: {
        name: p.name || 'Atleta',
        disciplina: p.discipline || 'gimnasio',
        objetivo: p.objective || 'volumen',
        nivel: p.experience_level || 'intermedio',
        peso: num(p.weight_kg, 78),
        pesoObjetivo: num(p.target_weight_kg, 82),
        frecuencia: p.weekly_frequency || 4,
        prefs: Array.isArray(p.dietary_prefs) && p.dietary_prefs.length ? p.dietary_prefs : ['omnivoro'],
        nutricion: p.nutrition_enabled !== false,
      },
      plan: p.plan || 'free',
      nutriGoals: { kcal: p.goal_kcal || 2600, protein: p.goal_protein_g || 165, carbs: p.goal_carbs_g || 280, fat: p.goal_fat_g || 78 },
      firstRun: !p.onboarding_completed,
    };
  }
  function stateToProfileRow(s) {
    const p = s.profile, g = (s.nutri && s.nutri.goals) || {};
    return {
      id: userId,
      name: p.name,
      discipline: p.disciplina,
      objective: p.objetivo,
      experience_level: p.nivel,
      weight_kg: p.peso,
      target_weight_kg: p.pesoObjetivo,
      weekly_frequency: p.frecuencia,
      dietary_prefs: p.prefs && p.prefs.length ? p.prefs : ['omnivoro'],
      nutrition_enabled: !!p.nutricion,
      plan: s.plan,
      goal_kcal: g.kcal, goal_protein_g: g.protein, goal_carbs_g: g.carbs, goal_fat_g: g.fat,
      onboarding_completed: !s.firstRun,
      updated_at: new Date().toISOString(),
    };
  }
  function reToExercise(re) {
    const ex = re.exercise || {};
    return {
      id: re.id, rexId: re.id, exercise_id: ex.id,
      name: ex.name, short: shortName(ex.name), group: ex.muscle_group || 'General',
      icon: ex.icon || 'dumbbell', disc: ex.discipline || 'gimnasio',
      weight: num(re.weight_kg, 0), repMin: re.rep_min, repMax: re.rep_max,
      sets: buildSets(re.target_sets, re.rep_max),
    };
  }

  // ============ auth ============
  async function init() {
    if (!client) return { authed: false, user: null };
    try {
      const { data } = await client.auth.getSession();
      const session = data && data.session;
      if (session && session.user) { userId = session.user.id; return { authed: true, user: session.user }; }
      return { authed: false, user: null };
    } catch (e) { console.warn('[sync] init failed', e); return { authed: false, user: null }; }
  }

  // current session (used to poll for the session settling after an OAuth redirect)
  async function currentSession() {
    if (!client) return null;
    try {
      const { data } = await client.auth.getSession();
      const session = data && data.session;
      if (session && session.user) { userId = session.user.id; return session; }
    } catch (e) { /* ignore */ }
    return null;
  }

  function onAuth(cb) {
    if (!client) return;
    client.auth.onAuthStateChange(function (event, session) {
      userId = session && session.user ? session.user.id : null;
      if (event === 'SIGNED_OUT') { routineId = null; sessionId = null; }
      cb(event, session);
    });
  }

  async function signUp(email, password, name) {
    if (!client) return { ok: false, error: 'Sin conexión con el servidor.' };
    try {
      const { data, error } = await client.auth.signUp({ email: email, password: password, options: { data: { name: name || email.split('@')[0] } } });
      if (error) return { ok: false, error: error.message };
      userId = data.user ? data.user.id : null;
      return { ok: true, session: data.session, needsConfirmation: !data.session };
    } catch (e) { return { ok: false, error: String(e.message || e) }; }
  }

  async function signInWithProvider(provider) {
    if (!client) return { ok: false, error: 'Sin conexión con el servidor.' };
    try {
      const redirectTo = window.location.origin + window.location.pathname;
      const { error } = await client.auth.signInWithOAuth({ provider: provider, options: { redirectTo: redirectTo } });
      if (error) return { ok: false, error: error.message };
      return { ok: true }; // the browser is now redirecting to the provider
    } catch (e) { return { ok: false, error: String(e.message || e) }; }
  }

  async function signIn(email, password) {
    if (!client) return { ok: false, error: 'Sin conexión con el servidor.' };
    try {
      const { data, error } = await client.auth.signInWithPassword({ email: email, password: password });
      if (error) return { ok: false, error: error.message };
      userId = data.user ? data.user.id : null;
      return { ok: true, session: data.session };
    } catch (e) { return { ok: false, error: String(e.message || e) }; }
  }

  async function signOut() {
    if (!client) return;
    try { await client.auth.signOut(); } catch (e) { /* ignore */ }
    userId = null; routineId = null; sessionId = null;
  }

  // ============ load everything for the signed-in user ============
  async function loadUserData() {
    if (!client || !userId) return null;
    const out = {};
    try {
      // profile (created by the on-signup trigger)
      const { data: prof } = await client.from('profiles').select('*').eq('id', userId).maybeSingle();
      if (prof) Object.assign(out, profileToState(prof));

      // food presets (shared catalog + user's own)
      const { data: foods } = await client.from('foods').select('id, name, kcal, protein_g, carbs_g, fat_g, quality').order('name');
      if (foods && foods.length) {
        out.presets = foods.slice(0, 12).map(function (f) {
          return { food_id: f.id, n: f.name, k: f.kcal, p: num(f.protein_g, 0), c: num(f.carbs_g, 0), f: num(f.fat_g, 0), q: f.quality };
        });
      }

      // routine (+ its exercises); seed a default one on first login
      out.exercises = await loadOrSeedRoutine();

      // today's nutrition entries
      out.meals = await loadTodayMeals();
    } catch (e) { console.warn('[sync] loadUserData partial failure', e); }
    return out;
  }

  async function loadOrSeedRoutine() {
    // existing active routine?
    const { data: routines } = await client.from('routines').select('id').eq('user_id', userId).eq('is_active', true).order('position').limit(1);
    if (routines && routines.length) {
      routineId = routines[0].id;
    } else {
      routineId = await seedDefaultRoutine();
    }
    if (!routineId) return null;
    const { data: res } = await client
      .from('routine_exercises')
      .select('id, position, weight_kg, rep_min, rep_max, target_sets, exercise:exercises(id, name, muscle_group, discipline, icon)')
      .eq('routine_id', routineId).order('position');
    if (!res || !res.length) return null;
    return res.map(reToExercise);
  }

  async function seedDefaultRoutine() {
    try {
      const slugs = DEFAULT_ROUTINE.map(function (d) { return d.slug; });
      const { data: cat } = await client.from('exercises').select('id, slug').in('slug', slugs).is('user_id', null);
      const bySlug = {};
      (cat || []).forEach(function (c) { bySlug[c.slug] = c.id; });
      const { data: routine, error } = await client.from('routines').insert({ user_id: userId, name: 'Empuje · Día 2', position: 0 }).select('id').single();
      if (error || !routine) return null;
      const rows = DEFAULT_ROUTINE.filter(function (d) { return bySlug[d.slug]; }).map(function (d, i) {
        return { routine_id: routine.id, exercise_id: bySlug[d.slug], position: i, weight_kg: d.weight, rep_min: d.repMin, rep_max: d.repMax, target_sets: d.sets };
      });
      if (rows.length) await client.from('routine_exercises').insert(rows);
      return routine.id;
    } catch (e) { console.warn('[sync] seedDefaultRoutine failed', e); return null; }
  }

  async function loadTodayMeals() {
    const meals = { desayuno: [], comida: [], cena: [], snacks: [] };
    const { data: rows } = await client.from('nutrition_entries').select('id, meal, name, kcal, protein_g, carbs_g, fat_g, quality').eq('user_id', userId).eq('log_date', today());
    (rows || []).forEach(function (r) {
      if (!meals[r.meal]) meals[r.meal] = [];
      meals[r.meal].push({ entry_id: r.id, n: r.name, k: r.kcal, p: num(r.protein_g, 0), c: num(r.carbs_g, 0), f: num(r.fat_g, 0), q: r.quality });
    });
    return meals;
  }

  // ============ writes (all best-effort) ============
  async function saveProfile(s) {
    if (!client || !userId) return;
    try { await client.from('profiles').upsert(stateToProfileRow(s), { onConflict: 'id' }); } catch (e) { console.warn('[sync] saveProfile', e); }
    // keep a body-weight data point in sync with the profile weight
    if (s.profile && s.profile.peso) recordBodyWeight(s.profile.peso);
  }

  async function ensureCustomExercise(ex) {
    // returns an exercise catalog id for an app exercise, creating a custom row if needed
    if (ex.exercise_id) return ex.exercise_id;
    try {
      const { data } = await client.from('exercises').insert({
        user_id: userId, name: ex.name || 'Ejercicio', muscle_group: ex.group || 'General',
        discipline: ex.disc || 'gimnasio', icon: ex.icon || 'dumbbell',
      }).select('id').single();
      if (data) { ex.exercise_id = data.id; return data.id; }
    } catch (e) { console.warn('[sync] ensureCustomExercise', e); }
    return null;
  }

  async function saveRoutine(exercises) {
    if (!client || !userId || !routineId) return;
    try {
      // resolve catalog ids (create custom rows as needed)
      const rows = [];
      for (let i = 0; i < exercises.length; i++) {
        const ex = exercises[i];
        const exId = await ensureCustomExercise(ex);
        if (!exId) continue;
        rows.push({ routine_id: routineId, exercise_id: exId, position: i, weight_kg: ex.weight, rep_min: ex.repMin, rep_max: ex.repMax, target_sets: (ex.sets && ex.sets.length) || 3 });
      }
      // replace the routine's exercise set
      await client.from('routine_exercises').delete().eq('routine_id', routineId);
      if (rows.length) await client.from('routine_exercises').insert(rows);
    } catch (e) { console.warn('[sync] saveRoutine', e); }
  }

  async function ensureSession(routineName) {
    if (!client || !userId) return null;
    if (sessionId) return sessionId;
    try {
      const { data } = await client.from('workout_sessions').insert({ user_id: userId, routine_id: routineId, name: routineName || 'Sesión', started_at: new Date().toISOString() }).select('id').single();
      if (data) sessionId = data.id;
    } catch (e) { console.warn('[sync] ensureSession', e); }
    return sessionId;
  }

  async function logSet(payload) {
    // payload: { exercise, setIndex, setType, targetReps, loggedReps, weight, routineName }
    if (!client || !userId) return;
    try {
      const sid = await ensureSession(payload.routineName);
      const exId = await ensureCustomExercise(payload.exercise);
      if (!sid || !exId) return;
      await client.from('workout_sets').insert({
        session_id: sid, user_id: userId, exercise_id: exId,
        set_index: payload.setIndex, set_type: payload.setType,
        target_reps: payload.targetReps, logged_reps: payload.loggedReps, weight_kg: payload.weight,
      });
    } catch (e) { console.warn('[sync] logSet', e); }
  }

  async function endSession(durationSeconds) {
    if (!client || !userId || !sessionId) return;
    try {
      await client.from('workout_sessions').update({ ended_at: new Date().toISOString(), duration_seconds: durationSeconds || null }).eq('id', sessionId);
    } catch (e) { console.warn('[sync] endSession', e); }
    sessionId = null;
  }

  async function addNutrition(meal, food) {
    if (!client || !userId) return null;
    try {
      const { data } = await client.from('nutrition_entries').insert({
        user_id: userId, log_date: today(), meal: meal, food_id: food.food_id || null,
        name: food.n, kcal: food.k, protein_g: food.p, carbs_g: food.c, fat_g: food.f, quality: food.q, quantity: 1,
      }).select('id').single();
      return data ? data.id : null;
    } catch (e) { console.warn('[sync] addNutrition', e); return null; }
  }

  async function removeNutrition(entryId) {
    if (!client || !userId || !entryId) return;
    try { await client.from('nutrition_entries').delete().eq('id', entryId); } catch (e) { console.warn('[sync] removeNutrition', e); }
  }

  async function recordBodyWeight(kg) {
    if (!client || !userId) return;
    try { await client.from('body_measurements').upsert({ user_id: userId, measured_on: today(), weight_kg: kg }, { onConflict: 'user_id,measured_on' }); } catch (e) { /* ignore */ }
  }

  async function saveDietPlan(plan) {
    if (!client || !userId) return;
    try { await client.from('diet_plans').insert({ user_id: userId, total_kcal: plan.total_kcal, total_protein_g: plan.total_protein_g, meals: plan.meals || [], shopping_list: plan.shopping_list || [] }); } catch (e) { console.warn('[sync] saveDietPlan', e); }
  }

  window.Sync = {
    available: hasClient,
    client: client,
    getUserId: function () { return userId; },
    init: init, currentSession: currentSession, onAuth: onAuth, signUp: signUp, signIn: signIn, signInWithProvider: signInWithProvider, signOut: signOut,
    loadUserData: loadUserData, saveProfile: saveProfile, saveRoutine: saveRoutine,
    ensureSession: ensureSession, logSet: logSet, endSession: endSession,
    addNutrition: addNutrition, removeNutrition: removeNutrition,
    recordBodyWeight: recordBodyWeight, saveDietPlan: saveDietPlan,
  };
})();
