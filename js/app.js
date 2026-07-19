/* Rep-Eat — screen renderers + render loop. Ported from the Rep-Eat design comp. */
(function () {
  'use strict';
  const S = window.Store;
  const U = window.UI;
  const Sync = window.Sync;
  const { icon, esc, css, Button, IconButton, Badge, Card, StatNumber, ProgressRing, Sparkline, Stepper, Switch, BottomNav, Toast } = U;

  // ---- static content ----
  const INSTR = {
    _default: { steps: ['Colócate en posición de inicio con el core activo.', 'Ejecuta el movimiento de forma controlada.', 'Vuelve al inicio sin perder tensión.'], muscles: ['Objetivo principal', 'Sinergistas'], tips: 'Mantén una técnica limpia antes de añadir carga.' },
    'Press banca lastrado': { steps: ['Túmbate con los omóplatos retraídos y los pies firmes.', 'Baja la barra al esternón controlando 2 segundos.', 'Empuja hasta extensión sin bloquear de golpe.'], muscles: ['Pectoral mayor', 'Tríceps', 'Deltoides anterior'], tips: 'Si superas 10 reps limpias, sube 2.5 kg la próxima sesión.' },
    'Dominadas lastradas': { steps: ['Cuelga con agarre prono a la anchura de los hombros.', 'Tira llevando el pecho a la barra, codos hacia abajo.', 'Baja controlado hasta extensión completa.'], muscles: ['Dorsal ancho', 'Bíceps', 'Romboides'], tips: 'Añade lastre cuando hagas 8 reps estrictas.' },
    'Fondos en paralelas': { steps: ['Sostente en paralelas con los brazos extendidos.', 'Baja inclinando ligeramente el torso hacia delante.', 'Empuja hasta arriba sin encoger los hombros.'], muscles: ['Pectoral inferior', 'Tríceps', 'Deltoides anterior'], tips: 'Inclínate más para enfatizar pecho, vertical para tríceps.' },
    'Press militar': { steps: ['De pie, barra a la altura de las clavículas.', 'Empuja sobre la cabeza extendiendo los codos.', 'Baja controlado a la posición inicial.'], muscles: ['Deltoides', 'Tríceps', 'Trapecio superior'], tips: 'Aprieta glúteos y core para no arquear la espalda.' },
  };
  const OBJ_LABEL = { volumen: 'Volumen', definicion: 'Definición', mantenimiento: 'Mantenimiento' };
  const NIVEL_LABEL = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado' };
  const PREF_LABEL = { omnivoro: 'Omnívoro', vegetariano: 'Vegetariano', vegano: 'Vegano', singluten: 'Sin gluten', lactosa: 'Sin lactosa', frutossecos: 'Sin frutos secos' };
  const PLAN_LABEL = { free: 'Free', pro: 'Pro', elite: 'Elite' };

  // ---- style helpers ----
  const chipCard = (sel) => css({ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 16px', borderRadius: 16, cursor: 'pointer', background: sel ? 'var(--accent-primary-tint)' : 'var(--bg-card)', border: '1px solid ' + (sel ? 'var(--accent-primary)' : 'var(--border-subtle)'), transition: 'var(--transition-fast)' });
  const pillChip = (sel) => css({ padding: '9px 16px', borderRadius: 99, cursor: 'pointer', fontSize: 13, fontWeight: 600, background: sel ? 'var(--accent-primary)' : 'var(--bg-card)', color: sel ? 'var(--accent-primary-on)' : 'var(--text-secondary)', border: '1px solid ' + (sel ? 'transparent' : 'var(--border-subtle)'), transition: 'var(--transition-fast)', whiteSpace: 'nowrap' });
  const pillTab = (sel) => css({ flex: 1, textAlign: 'center', padding: '9px 12px', borderRadius: 99, cursor: 'pointer', fontSize: 13, fontWeight: 600, background: sel ? 'var(--bg-card)' : 'transparent', color: sel ? 'var(--text-primary)' : 'var(--text-tertiary)', transition: 'var(--transition-fast)' });
  const qBadge = (q) => css({ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 99, color: q >= 85 ? 'var(--accent-primary)' : q >= 75 ? 'var(--accent-secondary)' : 'var(--warning)', background: q >= 85 ? 'var(--accent-primary-tint)' : q >= 75 ? 'var(--accent-secondary-tint)' : 'rgba(255,176,32,.12)' });
  const b = U.bind;

  // ============ SCREENS ============

  function screenOnboarding(s) {
    const dots = [0, 1, 2, 3, 4].map((i) => '<div style="height:4px;flex:1;border-radius:99px;background:' + (i <= s.obStep ? 'var(--accent-primary)' : 'var(--border-default)') + '"></div>').join('');
    const title = ['Elige tu disciplina', 'Tu objetivo', 'Preferencias alimenticias', 'Módulo de nutrición', 'Nivel y frecuencia'][s.obStep];
    const sub = ['Adaptamos ejercicios y terminología a cómo entrenas.', 'Calibramos la progresión de cargas y tus calorías objetivo.', 'Filtramos alimentos y generamos dietas compatibles.', 'Actívalo para score, macros y dietas. También puedes usar Rep-Eat solo para entrenar.', 'Ajustamos el volumen semanal y las sugerencias de rutina.'][s.obStep];

    let body = '';
    if (s.obStep === 0) {
      const opts = [{ v: 'gimnasio', label: 'Gimnasio', sub: 'Barras, mancuernas, discos', icon: 'dumbbell' }, { v: 'calistenia', label: 'Calistenia', sub: 'Peso corporal y lastre', icon: 'move-vertical' }];
      body = '<div style="display:flex;flex-direction:column;gap:12px">' + opts.map((o) => {
        const sel = s.profile.disciplina === o.v;
        return '<div style="' + chipCard(sel) + '" data-tap="' + b(() => S.setProfile({ disciplina: o.v })) + '">' +
          '<div style="width:44px;height:44px;border-radius:12px;background:var(--bg-inset);display:flex;align-items:center;justify-content:center;flex-shrink:0">' + icon(o.icon, { size: 22, color: 'var(--accent-primary)' }) + '</div>' +
          '<div style="flex:1"><div style="color:var(--text-primary);font-weight:600;font-size:16px">' + o.label + '</div><div style="color:var(--text-tertiary);font-size:13px">' + o.sub + '</div></div>' +
          (sel ? icon('check-circle-2', { size: 22, color: 'var(--accent-primary)' }) : '') + '</div>';
      }).join('') + '</div>';
    } else if (s.obStep === 1) {
      const opts = [{ v: 'volumen', label: 'Volumen', sub: 'Ganar músculo' }, { v: 'definicion', label: 'Definición', sub: 'Perder grasa' }, { v: 'mantenimiento', label: 'Mantenimiento', sub: 'Sostener' }];
      body = '<div style="display:flex;flex-direction:column;gap:10px;margin-bottom:22px">' + opts.map((o) => {
        const sel = s.profile.objetivo === o.v;
        const st = css({ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 16px', borderRadius: 16, cursor: 'pointer', background: sel ? 'var(--accent-primary-tint)' : 'var(--bg-card)', border: '1px solid ' + (sel ? 'var(--accent-primary)' : 'var(--border-subtle)') });
        return '<div style="' + st + '" data-tap="' + b(() => S.setProfile({ objetivo: o.v })) + '">' +
          '<div style="flex:1"><div style="color:var(--text-primary);font-weight:600;font-size:15px">' + o.label + '</div><div style="color:var(--text-tertiary);font-size:13px">' + o.sub + '</div></div>' +
          (sel ? icon('check-circle-2', { size: 20, color: 'var(--accent-primary)' }) : '') + '</div>';
      }).join('') + '</div>' +
        '<div style="display:flex;gap:12px">' +
        '<div style="flex:1;background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:16px;padding:14px 10px"><div style="text-align:center;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:8px">Peso actual</div>' + Stepper({ value: s.profile.peso, unit: 'kg', size: 'md', onDec: () => S.setProfile({ peso: +(s.profile.peso - 0.5).toFixed(1) }), onInc: () => S.setProfile({ peso: +(s.profile.peso + 0.5).toFixed(1) }) }) + '</div>' +
        '<div style="flex:1;background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:16px;padding:14px 10px"><div style="text-align:center;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:8px">Objetivo</div>' + Stepper({ value: s.profile.pesoObjetivo, unit: 'kg', size: 'md', onDec: () => S.setProfile({ pesoObjetivo: +(s.profile.pesoObjetivo - 0.5).toFixed(1) }), onInc: () => S.setProfile({ pesoObjetivo: +(s.profile.pesoObjetivo + 0.5).toFixed(1) }) }) + '</div>' +
        '</div>';
    } else if (s.obStep === 2) {
      const opts = [['omnivoro', 'Omnívoro'], ['vegetariano', 'Vegetariano'], ['vegano', 'Vegano'], ['singluten', 'Sin gluten'], ['lactosa', 'Sin lactosa'], ['frutossecos', 'Alergia frutos secos']];
      body = '<div style="display:flex;flex-wrap:wrap;gap:10px">' + opts.map(([v, label]) => {
        const sel = s.profile.prefs.includes(v);
        return '<div style="' + pillChip(sel) + '" data-tap="' + b(() => S.togglePref(v)) + '">' + label + '</div>';
      }).join('') + '</div>';
    } else if (s.obStep === 3) {
      body = '<div style="background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:16px;padding:18px 16px">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">' +
        '<div style="display:flex;align-items:center;gap:12px"><div style="width:44px;height:44px;border-radius:12px;background:var(--accent-secondary-tint);display:flex;align-items:center;justify-content:center">' + icon('utensils', { size: 22, color: 'var(--accent-secondary)' }) + '</div><div style="font-family:var(--font-display);font-weight:600;font-size:16px;color:var(--text-primary)">Módulo de nutrición</div></div>' +
        Switch({ checked: s.profile.nutricion, onChange: () => S.setProfile({ nutricion: !s.profile.nutricion }) }) +
        '</div><div style="color:var(--text-secondary);font-size:13px;line-height:1.5">Registro de comidas, score nutricional, objetivos de macros y generador de dietas. Si lo desactivas, Rep-Eat funciona solo como app de entrenamiento.</div></div>';
    } else if (s.obStep === 4) {
      const opts = [['principiante', 'Principiante'], ['intermedio', 'Intermedio'], ['avanzado', 'Avanzado']];
      body = '<div style="margin-bottom:24px"><div style="font-size:13px;color:var(--text-secondary);margin-bottom:10px">Nivel de experiencia</div><div style="display:flex;gap:10px">' +
        opts.map(([v, label]) => '<div style="' + pillChip(s.profile.nivel === v) + '" data-tap="' + b(() => S.setProfile({ nivel: v })) + '">' + label + '</div>').join('') + '</div></div>' +
        '<div style="background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:16px;padding:16px 14px"><div style="text-align:center;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:10px">Días por semana</div>' +
        Stepper({ value: s.profile.frecuencia, unit: 'días', onDec: () => S.setProfile({ frecuencia: Math.max(1, s.profile.frecuencia - 1) }), onInc: () => S.setProfile({ frecuencia: Math.min(7, s.profile.frecuencia + 1) }) }) + '</div>';
    }

    const backBtn = s.obStep > 0 ? Button({ variant: 'secondary', size: 'lg', label: 'Atrás', onClick: S.obBack }) : '';
    const cta = s.obStep >= 4 ? 'Empezar' : 'Siguiente';

    return '<div style="padding:22px 20px 40px;min-height:100%;display:flex;flex-direction:column">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:22px">' + dots + '</div>' +
      '<div style="font-family:var(--font-display);font-weight:700;font-size:26px;color:var(--text-primary);letter-spacing:-.02em;line-height:1.15;margin-bottom:6px">' + title + '</div>' +
      '<div style="color:var(--text-secondary);font-size:14px;line-height:1.5;margin-bottom:26px">' + sub + '</div>' +
      '<div style="flex:1">' + body + '</div>' +
      '<div style="display:flex;gap:10px;margin-top:24px">' + backBtn +
      '<div style="flex:1">' + Button({ variant: 'primary', size: 'lg', full: true, label: cta, onClick: S.obNext }) + '</div>' +
      '</div></div>';
  }

  function homeExercises(s) {
    return s.exercises.map((e, i) => {
      return '<div style="' + css({ padding: '13px 15px' }) + '" class="card">' +
        '<div style="display:flex;align-items:center;gap:12px;cursor:pointer" data-tap="' + b(() => S.openDetail(e)) + '">' +
        '<div style="width:40px;height:40px;border-radius:12px;background:var(--bg-inset);display:flex;align-items:center;justify-content:center;flex-shrink:0">' + icon(e.icon, { size: 20, color: 'var(--accent-primary)' }) + '</div>' +
        '<div style="flex:1;min-width:0"><div style="color:var(--text-primary);font-weight:600;font-size:15px">' + esc(e.name) + '</div>' +
        '<div style="font-family:var(--font-mono);color:var(--text-secondary);font-size:12px">' + esc(e.weight + ' kg · ' + e.repMin + '-' + e.repMax + ' reps · ' + e.sets.length + ' series') + '</div></div>' +
        icon('chevron-right', { size: 18, color: 'var(--text-tertiary)' }) + '</div></div>';
    }).join('');
  }

  function screenHome(s) {
    const done = S.doneSets(), total = S.totalSets();
    const sessionCta = done > 0 ? 'Continuar sesión' : 'Empezar sesión';
    const stats = [{ value: '6', unit: 'sem', label: 'Racha' }, { value: '18', unit: 'kg', label: 'Vol. lastre' }, { value: '82', unit: '/100', label: 'Nutri hoy' }];
    const hero = Card({ elevated: true, style: { marginBottom: 4 } },
      '<div style="display:flex;justify-content:space-between;align-items:flex-start">' +
      '<div><div style="color:var(--text-tertiary);font-size:12px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:6px">Entreno de hoy</div>' +
      '<div style="font-family:var(--font-display);font-weight:700;font-size:20px;color:var(--text-primary);margin-bottom:4px">Empuje · Día 2</div>' +
      '<div style="font-family:var(--font-mono);color:var(--text-secondary);font-size:13px">Método 2-set · ' + s.exercises.length + ' ejercicios · ~52 min</div></div>' +
      ProgressRing({ value: done, max: total, size: 58, stroke: 6, label: done + '/' + total }) + '</div>' +
      '<div style="display:flex;gap:10px;margin-top:18px">' +
      '<div style="flex:1">' + Button({ variant: 'primary', size: 'lg', full: true, label: sessionCta, onClick: () => S.nav('session') }) + '</div>' +
      IconButton({ name: 'pencil', variant: 'secondary', size: 'lg', label: 'Editar rutina', onClick: () => S.nav('routineEdit') }) + '</div>');

    const statRow = '<div style="display:flex;gap:10px;margin:16px 0 22px">' + stats.map((st) =>
      Card({ padding: '14px 14px', style: { flex: 1 } }, StatNumber({ value: st.value, unit: st.unit, label: st.label, size: 'md' }))).join('') + '</div>';

    return '<div style="padding:8px 18px 30px">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">' +
      '<div><div style="color:var(--text-tertiary);font-size:13px">Miércoles · semana 6</div>' +
      '<div style="font-family:var(--font-display);font-weight:700;font-size:24px;color:var(--text-primary);letter-spacing:-.02em">Hola, ' + esc(s.profile.name) + '</div></div>' +
      Badge({ tone: 'accent', label: PLAN_LABEL[s.plan] }) + '</div>' +
      hero + statRow +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px">' +
      '<div style="font-family:var(--font-display);font-weight:600;font-size:16px;color:var(--text-primary)">Rutina de hoy</div>' +
      '<span style="font-size:13px;color:var(--accent-primary);cursor:pointer" data-tap="' + b(() => S.nav('library')) + '">Biblioteca</span></div>' +
      '<div style="display:flex;flex-direction:column;gap:10px">' + homeExercises(s) + '</div></div>';
  }

  function screenSession(s) {
    const ex = S.cur();
    const csi = S.currentSetIdx(ex);
    const done = S.doneSets(), total = S.totalSets();
    const isWork = s.setType === 'work';
    const overRange = isWork && s.curReps > ex.repMax;
    const atTop = isWork && s.curReps >= ex.repMax;
    const belowRange = isWork && s.curReps < ex.repMin;

    const chips = s.exercises.map((e, i) => {
      const dn = e.sets.filter((x) => x.logged !== null).length;
      const st = css({ flexShrink: 0, padding: '8px 14px', borderRadius: 14, cursor: 'pointer', background: i === s.activeIdx ? 'var(--accent-primary-tint)' : 'var(--bg-card)', border: '1px solid ' + (i === s.activeIdx ? 'var(--accent-primary)' : 'var(--border-subtle)'), color: i === s.activeIdx ? 'var(--accent-primary)' : 'var(--text-secondary)' });
      return '<div data-tap="' + b(() => S.setActive(i)) + '" style="' + st + '"><div style="font-size:12px;font-weight:600;white-space:nowrap">' + esc(e.short) + '</div><div style="font-family:var(--font-mono);font-size:11px;opacity:.7">' + dn + '/' + e.sets.length + '</div></div>';
    }).join('');

    const setRows = ex.sets.map((st, i) => {
      const isCur = i === csi, dn = st.logged !== null;
      const label = (st.type === 'warmup' ? 'Calentamiento' : 'Trabajo') + ' · serie ' + (i + 1);
      const value = dn ? (st.logged + ' × ' + ex.weight + ' kg') : (isCur ? 'en curso' : st.target + ' obj.');
      const valColor = dn ? 'var(--accent-primary)' : (isCur ? 'var(--text-primary)' : 'var(--text-tertiary)');
      const rowStyle = css({ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 12px', borderRadius: 12, background: isCur ? 'var(--bg-inset)' : 'transparent', border: isCur ? '1px solid var(--border-default)' : '1px solid transparent' });
      const dotStyle = css({ width: 8, height: 8, borderRadius: 99, background: dn ? 'var(--accent-primary)' : (isCur ? 'var(--accent-secondary)' : 'var(--border-strong)') });
      return '<div style="' + rowStyle + '"><div style="display:flex;align-items:center;gap:9px"><div style="' + dotStyle + '"></div><span style="font-size:13px;color:var(--text-secondary)">' + label + '</span></div>' +
        '<div style="font-family:var(--font-mono);font-size:14px;font-weight:600;color:' + valColor + '">' + value + '</div></div>';
    }).join('');

    const setTypePillStyle = css({ fontSize: 11, fontWeight: 700, letterSpacing: '.04em', textTransform: 'uppercase', padding: '5px 12px', borderRadius: 99, cursor: 'pointer', background: isWork ? 'var(--accent-primary-tint)' : 'var(--bg-elevated)', color: isWork ? 'var(--accent-primary)' : 'var(--text-secondary)' });

    let progression = '';
    if (overRange) progression = '<div style="margin-bottom:12px">' + Badge({ tone: 'positive', label: 'Sube +2.5 kg la próxima sesión' }) + '</div>';
    else if (atTop) progression = '<div style="margin-bottom:12px">' + Badge({ tone: 'positive', label: 'Tope de rango — a un paso de subir carga' }) + '</div>';
    else if (belowRange) progression = '<div style="margin-bottom:12px">' + Badge({ tone: 'negative', label: 'Bajo rango — mantén o reduce carga' }) + '</div>';

    let rest = '';
    if (s.rest.running) {
      rest = '<div style="display:flex;align-items:center;justify-content:space-between;background:var(--accent-secondary-tint);border-radius:12px;padding:10px 14px;margin-bottom:12px">' +
        '<div style="display:flex;align-items:center;gap:8px;color:var(--accent-secondary)">' + icon('timer', { size: 18 }) + '<span style="font-size:13px;font-weight:600">Descanso</span></div>' +
        '<div style="display:flex;align-items:center;gap:12px"><span style="font-family:var(--font-mono);font-size:20px;font-weight:700;color:var(--accent-secondary)">' + S.fmtClock(s.rest.left) + '</span>' +
        '<span style="font-size:12px;color:var(--accent-secondary);cursor:pointer" data-tap="' + b(S.skipRest) + '">Saltar</span></div></div>';
    }

    const glow = (atTop || overRange) ? { boxShadow: 'var(--glow-accent)', border: '1px solid var(--accent-primary)' } : { boxShadow: 'var(--shadow-elevated)', border: '1px solid var(--border-subtle)' };

    const cardInner =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">' +
      '<div style="font-family:var(--font-display);font-weight:700;font-size:19px;color:var(--text-primary)">' + esc(ex.name) + '</div>' +
      '<span style="font-size:12px;color:var(--accent-primary);cursor:pointer" data-tap="' + b(() => S.openDetail(ex)) + '">Ver técnica</span></div>' +
      '<div style="font-family:var(--font-mono);font-size:12px;color:var(--text-tertiary);margin-bottom:16px">Objetivo ' + ex.repMin + '-' + ex.repMax + ' reps · ' + esc(ex.group) + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:7px;margin-bottom:18px">' + setRows + '</div>' +
      '<div style="background:var(--bg-inset);border-radius:16px;padding:16px 14px;margin-bottom:14px">' +
      '<div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:14px">' +
      '<span style="' + setTypePillStyle + '" data-tap="' + b(S.toggleSetType) + '">' + (isWork ? 'Serie de trabajo' : 'Calentamiento') + '</span>' +
      '<span style="font-family:var(--font-mono);font-size:12px;color:var(--text-tertiary)">serie ' + ((csi < 0 ? ex.sets.length : csi) + 1) + '</span></div>' +
      '<div style="display:flex;flex-direction:column;gap:16px">' +
      '<div><div style="text-align:center;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:8px">Lastre</div>' + Stepper({ value: s.curWeight, unit: 'kg', onDec: S.decWeight, onInc: S.incWeight }) + '</div>' +
      '<div><div style="text-align:center;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:8px">Repeticiones</div>' + Stepper({ value: s.curReps, unit: 'reps', onDec: S.decReps, onInc: S.incReps }) + '</div>' +
      '</div></div>' + progression + rest +
      Button({ variant: 'primary', size: 'lg', full: true, label: 'Registrar serie', onClick: S.logSet });

    return '<div style="padding:8px 18px 30px">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">' +
      IconButton({ name: 'x', variant: 'secondary', size: 'md', label: 'Salir', onClick: () => S.nav('home', 'home') }) +
      '<div style="flex:1"><div style="font-family:var(--font-display);font-weight:700;font-size:18px;color:var(--text-primary)">Empuje · Día 2</div>' +
      '<div style="font-family:var(--font-mono);color:var(--text-tertiary);font-size:12px">' + S.fmtClock(s.elapsed) + ' · ' + done + '/' + total + ' series</div></div>' +
      ProgressRing({ value: done, max: total, size: 44, stroke: 5, label: done + '/' + total }) + '</div>' +
      '<div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:8px;margin-bottom:16px">' + chips + '</div>' +
      Card({ elevated: true, style: glow }, cardInner) + '</div>';
  }

  function computeNutri(s) {
    const n = s.nutri, g = n.goals;
    const defs = [['desayuno', 'Desayuno', 'sunrise'], ['comida', 'Comida', 'sun'], ['cena', 'Cena', 'moon'], ['snacks', 'Snacks', 'cookie']];
    let tot = { k: 0, p: 0, c: 0, f: 0 }, qNum = 0, kSum = 0;
    defs.forEach(([key]) => n.meals[key].forEach((it) => { tot.k += it.k; tot.p += it.p; tot.c += it.c; tot.f += it.f; qNum += it.q * it.k; kSum += it.k; }));
    const qAvg = kSum ? qNum / kSum : 0;
    const kcalAlign = Math.max(0, 100 - Math.abs(tot.k - g.kcal) / g.kcal * 100);
    const pAlign = Math.min(100, tot.p / g.protein * 100);
    const score = Math.round(qAvg * 0.5 + kcalAlign * 0.25 + pAlign * 0.25);
    return { n, g, defs, tot, score };
  }

  function screenNutrition(s) {
    const { n, g, defs, tot, score } = computeNutri(s);
    const scoreLabel = score >= 80 ? 'Excelente' : score >= 60 ? 'Buen día' : 'Mejorable';
    const scoreColor = score >= 80 ? 'var(--accent-primary)' : score >= 60 ? 'var(--accent-secondary)' : 'var(--warning)';
    const macros = [
      { label: 'Proteína', v: Math.round(tot.p), max: g.protein, accent: 'secondary' },
      { label: 'Carbos', v: Math.round(tot.c), max: g.carbs, accent: 'primary' },
      { label: 'Grasas', v: Math.round(tot.f), max: g.fat, accent: 'primary' },
    ];

    const heroCard = Card({ elevated: true, style: { boxShadow: 'var(--shadow-elevated)', border: '1px solid var(--border-subtle)' } },
      '<div style="display:flex;align-items:center;gap:18px">' +
      ProgressRing({ value: score, max: 100, size: 88, stroke: 8, label: score, sub: 'score' }) +
      '<div style="flex:1"><div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:4px">Score nutricional</div>' +
      '<div style="font-family:var(--font-display);font-weight:700;font-size:20px;color:' + scoreColor + ';margin-bottom:6px">' + scoreLabel + '</div>' +
      '<div style="font-size:13px;color:var(--text-secondary);line-height:1.4">Calidad de los alimentos y alineación con tu objetivo de ' + esc(OBJ_LABEL[s.profile.objetivo]) + '.</div></div></div>');

    const kcalCard = Card({ padding: '14px 16px', style: { flex: 1 } },
      '<div style="font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:6px">Calorías</div>' +
      '<div style="display:flex;align-items:baseline;gap:6px"><span style="font-family:var(--font-mono);font-weight:700;font-size:26px;color:var(--text-primary)">' + tot.k + '</span><span style="font-family:var(--font-mono);font-size:13px;color:var(--text-tertiary)">/ ' + g.kcal + '</span></div>' +
      '<div style="font-size:12px;color:var(--accent-primary);margin-top:2px">' + Math.max(0, g.kcal - tot.k) + ' kcal restantes</div>');

    const macroCard = Card({ padding: '14px 16px', style: { flex: 1 } },
      '<div style="font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:10px">Macros</div>' +
      '<div style="display:flex;flex-direction:column;gap:9px">' + macros.map((m) => {
        const pct = Math.min(100, Math.round(m.v / m.max * 100));
        const barColor = m.accent === 'secondary' ? 'var(--accent-secondary)' : 'var(--accent-primary)';
        return '<div><div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px"><span style="color:var(--text-secondary)">' + m.label + '</span><span style="font-family:var(--font-mono);color:var(--text-primary)">' + m.v + ' / ' + m.max + ' g</span></div>' +
          '<div style="height:5px;border-radius:99px;background:var(--bg-elevated);overflow:hidden"><div style="height:100%;border-radius:99px;width:' + pct + '%;background:' + barColor + ';transition:width .3s"></div></div></div>';
      }).join('') + '</div>');

    const addOptions = ['desayuno', 'comida', 'cena', 'snacks'];
    const addLabels = { desayuno: 'Desayuno', comida: 'Comida', cena: 'Cena', snacks: 'Snacks' };
    const addSelect = '<select data-change="' + b((e) => S.setAddMeal(e.target.value)) + '" style="background:var(--bg-inset);border:1px solid var(--border-default);border-radius:10px;padding:7px 10px;color:var(--text-primary);font-size:13px">' +
      addOptions.map((o) => '<option value="' + o + '"' + (n.addSel === o ? ' selected' : '') + '>' + addLabels[o] + '</option>').join('') + '</select>';

    const presets = '<div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:4px">' + n.presets.map((f) =>
      '<div data-tap="' + b(() => S.addFood(f)) + '" style="flex-shrink:0;background:var(--bg-inset);border:1px solid var(--border-default);border-radius:12px;padding:10px 12px;cursor:pointer;min-width:130px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><span style="font-size:13px;font-weight:600;color:var(--text-primary);white-space:nowrap">' + esc(f.n) + '</span><span style="' + qBadge(f.q) + '">' + f.q + '</span></div>' +
      '<div style="font-family:var(--font-mono);font-size:11px;color:var(--text-tertiary)">' + f.p + 'P · ' + f.k + ' kcal</div></div>').join('') + '</div>';

    const addFoodCard = '<div style="background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:16px;padding:14px 16px;margin-bottom:16px">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px"><div style="font-weight:600;font-size:14px;color:var(--text-primary)">Añadir alimento</div>' + addSelect + '</div>' + presets + '</div>';

    const meals = '<div style="display:flex;flex-direction:column;gap:14px">' + defs.map(([key, label, ic]) => {
      const items = n.meals[key];
      const kcal = items.reduce((a, x) => a + x.k, 0);
      let inner = '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">' + icon(ic, { size: 16, color: 'var(--text-secondary)' }) +
        '<span style="font-weight:600;font-size:14px;color:var(--text-primary)">' + label + '</span>' +
        '<span style="font-family:var(--font-mono);font-size:12px;color:var(--text-tertiary);margin-left:auto">' + kcal + ' kcal</span></div>';
      if (items.length === 0) inner += '<div style="border:1px dashed var(--border-default);border-radius:12px;padding:12px;text-align:center;color:var(--text-tertiary);font-size:13px">Sin alimentos registrados</div>';
      inner += '<div style="display:flex;flex-direction:column;gap:7px">' + items.map((it, idx) =>
        '<div style="display:flex;align-items:center;gap:10px;background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:12px;padding:11px 13px">' +
        '<div style="flex:1;min-width:0"><div style="font-size:14px;color:var(--text-primary);font-weight:500">' + esc(it.n) + '</div><div style="font-family:var(--font-mono);font-size:11px;color:var(--text-tertiary)">' + it.k + ' kcal · ' + it.p + 'P · ' + it.c + 'C · ' + it.f + 'G</div></div>' +
        '<span style="' + qBadge(it.q) + '">' + it.q + '</span>' +
        '<span data-tap="' + b(() => S.removeFood(key, idx)) + '" style="cursor:pointer;display:inline-flex">' + icon('x', { size: 16, color: 'var(--text-tertiary)' }) + '</span></div>').join('') + '</div>';
      return '<div>' + inner + '</div>';
    }).join('') + '</div>';

    return '<div style="padding:8px 18px 30px">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:18px">' +
      '<div><div style="color:var(--text-tertiary);font-size:13px">Hoy · miércoles</div><div style="font-family:var(--font-display);font-weight:700;font-size:24px;color:var(--text-primary)">Nutrición</div></div>' +
      IconButton({ name: 'sparkles', variant: 'secondary', size: 'md', label: 'Generar dieta', onClick: () => S.nav('dietPlan') }) + '</div>' +
      heroCard +
      '<div style="display:flex;gap:10px;margin:14px 0">' + kcalCard + macroCard + '</div>' +
      addFoodCard + meals +
      '<div style="margin-top:20px">' + Button({ variant: 'secondary', size: 'lg', full: true, label: 'Generar dieta y lista de la compra', onClick: () => S.nav('dietPlan') }) + '</div></div>';
  }

  function screenDietPlan(s) {
    const dietMeals = [
      { meal: 'Desayuno', icon: 'sunrise', items: 'Avena, plátano, claras de huevo, mantequilla de cacahuete', k: 560, p: 34 },
      { meal: 'Comida', icon: 'sun', items: 'Pechuga de pollo, arroz integral, brócoli, aceite de oliva', k: 720, p: 58 },
      { meal: 'Merienda', icon: 'cookie', items: 'Yogur griego, frutos secos, arándanos', k: 340, p: 22 },
      { meal: 'Cena', icon: 'moon', items: 'Salmón, boniato, espárragos', k: 620, p: 45 },
    ];
    const shopping = [
      { cat: 'Proteínas', icon: 'beef', items: ['Pechuga de pollo · 1 kg', 'Salmón · 400 g', 'Huevos · 12 u', 'Yogur griego · 1 kg'] },
      { cat: 'Carbohidratos', icon: 'wheat', items: ['Avena · 500 g', 'Arroz integral · 1 kg', 'Boniato · 800 g', 'Plátanos · 6 u'] },
      { cat: 'Verduras', icon: 'carrot', items: ['Brócoli · 500 g', 'Espárragos · 400 g', 'Arándanos · 250 g'] },
      { cat: 'Grasas y otros', icon: 'droplet', items: ['Aceite de oliva · 500 ml', 'Frutos secos · 300 g', 'Mantequilla de cacahuete · 350 g'] },
    ];
    const meals = dietMeals.map((d) => Card({ padding: '13px 15px' },
      '<div style="display:flex;align-items:center;gap:12px">' +
      '<div style="width:38px;height:38px;border-radius:11px;background:var(--bg-inset);display:flex;align-items:center;justify-content:center;flex-shrink:0">' + icon(d.icon, { size: 19, color: 'var(--accent-secondary)' }) + '</div>' +
      '<div style="flex:1"><div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font-weight:600;font-size:14px;color:var(--text-primary)">' + d.meal + '</span><span style="font-family:var(--font-mono);font-size:12px;color:var(--text-tertiary)">' + d.k + ' kcal · ' + d.p + 'g P</span></div>' +
      '<div style="font-size:12px;color:var(--text-secondary);margin-top:2px">' + esc(d.items) + '</div></div></div>')).join('');
    const cats = shopping.map((cat) => Card({ padding: '13px 15px' },
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">' + icon(cat.icon, { size: 16, color: 'var(--text-secondary)' }) + '<span style="font-weight:600;font-size:13px;color:var(--text-primary);letter-spacing:.02em">' + cat.cat + '</span></div>' +
      '<div style="display:flex;flex-direction:column;gap:8px">' + cat.items.map((it) => '<div style="display:flex;align-items:center;gap:10px"><div style="width:16px;height:16px;border-radius:5px;border:1.5px solid var(--border-strong)"></div><span style="font-size:13px;color:var(--text-secondary)">' + esc(it) + '</span></div>').join('') + '</div>')).join('');

    return '<div style="padding:8px 18px 30px">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:18px">' +
      IconButton({ name: 'arrow-left', variant: 'secondary', size: 'md', label: 'Volver', onClick: () => S.nav('profile', 'profile') }) +
      '<div style="flex:1"><div style="font-family:var(--font-display);font-weight:700;font-size:20px;color:var(--text-primary)">Dieta generada</div><div style="font-family:var(--font-mono);font-size:12px;color:var(--text-tertiary)">2240 kcal · 159 g proteína</div></div>' +
      Badge({ tone: 'info', label: 'Elite' }) + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:10px;margin-bottom:22px">' + meals + '</div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">' + icon('shopping-cart', { size: 18, color: 'var(--accent-primary)' }) + '<span style="font-family:var(--font-display);font-weight:600;font-size:16px;color:var(--text-primary)">Lista de la compra</span></div>' +
      '<div style="display:flex;flex-direction:column;gap:12px">' + cats + '</div>' +
      '<div style="margin-top:20px">' + Button({ variant: 'secondary', size: 'lg', full: true, label: 'Generar otra dieta', onClick: () => S.showToast('Nueva dieta generada para tu objetivo') }) + '</div></div>';
  }

  function screenReports(s) {
    const weekStats = [{ value: '4/4', label: 'Sesiones' }, { value: '+6', unit: 'kg', label: 'Progresión' }, { value: '2540', unit: 'kcal', label: 'Media diaria' }, { value: '86', unit: '%', label: 'Adherencia' }];
    const exTrends = [
      { name: 'Press banca lastrado', unit: 'kg', points: [70, 72.5, 75, 75, 77.5, 80, 82.5], delta: '+12.5 kg', up: true },
      { name: 'Dominadas lastradas', unit: 'kg', points: [5, 7.5, 10, 10, 12.5, 15, 20], delta: '+15 kg', up: true },
      { name: 'Fondos en paralelas', unit: 'reps', points: [8, 9, 9, 10, 10, 11, 10], delta: 'estancado', up: false },
    ];
    const macroAdh = [{ label: 'Calorías', v: 92 }, { label: 'Proteína', v: 86 }, { label: 'Adherencia dieta', v: 78 }];
    const bwPoints = [76.2, 76.8, 77.1, 77.5, 77.9, 78.1, 78.4];

    const statsGrid = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:20px">' +
      weekStats.map((w) => Card({ padding: '13px 15px' }, StatNumber({ value: w.value, unit: w.unit, label: w.label, size: 'md' }))).join('') + '</div>';

    const trends = '<div style="display:flex;flex-direction:column;gap:10px;margin-bottom:22px">' + exTrends.map((t) => {
      const last = t.points[t.points.length - 1];
      const deltaColor = t.up ? 'var(--accent-primary)' : 'var(--warning)';
      return Card({ padding: '14px 16px' },
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">' +
        '<div><div style="font-weight:600;font-size:14px;color:var(--text-primary)">' + esc(t.name) + '</div><div style="font-family:var(--font-mono);font-size:12px;color:var(--text-tertiary)">actual ' + last + ' ' + t.unit + '</div></div>' +
        '<span style="font-family:var(--font-mono);font-size:13px;font-weight:700;color:' + deltaColor + '">' + t.delta + '</span></div>' +
        Sparkline({ points: t.points, width: 300, height: 40, accent: 'primary' }));
    }).join('') + '</div>';

    const bwCard = Card({ padding: '14px 16px', style: { flex: 1 } },
      '<div style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:6px">Peso corporal</div>' +
      '<div style="display:flex;align-items:baseline;gap:6px;margin-bottom:8px"><span style="font-family:var(--font-mono);font-weight:700;font-size:24px;color:var(--text-primary)">78.4</span><span style="font-family:var(--font-mono);font-size:13px;color:var(--accent-secondary)">kg</span></div>' +
      Sparkline({ points: bwPoints, width: 130, height: 36, accent: 'secondary' }) +
      '<div style="font-size:11px;color:var(--text-tertiary);margin-top:6px">+2.2 kg / 6 sem</div>');

    const adhCard = Card({ padding: '14px 16px', style: { flex: 1 } },
      '<div style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:12px">Adherencia nutrición</div>' +
      '<div style="display:flex;flex-direction:column;gap:10px">' + macroAdh.map((m) => {
        const barColor = m.v >= 85 ? 'var(--accent-primary)' : 'var(--accent-secondary)';
        return '<div><div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px"><span style="color:var(--text-secondary)">' + m.label + '</span><span style="font-family:var(--font-mono);color:var(--text-primary)">' + m.v + '%</span></div>' +
          '<div style="height:5px;border-radius:99px;background:var(--bg-elevated);overflow:hidden"><div style="height:100%;width:' + m.v + '%;border-radius:99px;background:' + barColor + '"></div></div></div>';
      }).join('') + '</div>');

    const crossCard = Card({ style: { border: '1px solid var(--accent-primary)', boxShadow: 'var(--glow-accent)' } },
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">' + icon('zap', { size: 18, color: 'var(--accent-primary)' }) + '<span style="font-weight:600;font-size:14px;color:var(--text-primary)">Cruce entreno-nutrición</span></div>' +
      '<div style="font-size:14px;color:var(--text-secondary);line-height:1.5">Tus semanas con más de 170 g de proteína coinciden con el 80 % de tus subidas de carga.</div>');

    return '<div style="padding:8px 18px 30px">' +
      '<div style="margin-bottom:18px"><div style="color:var(--text-tertiary);font-size:13px">Últimas 6 semanas</div><div style="font-family:var(--font-display);font-weight:700;font-size:24px;color:var(--text-primary)">Tu evolución</div></div>' +
      statsGrid +
      '<div style="font-family:var(--font-display);font-weight:600;font-size:16px;color:var(--text-primary);margin-bottom:12px">Progresión por ejercicio</div>' + trends +
      '<div style="display:flex;gap:10px;margin-bottom:22px">' + bwCard + adhCard + '</div>' + crossCard + '</div>';
  }

  function screenLibrary(s) {
    const groups = ['todos', 'Pecho', 'Espalda', 'Pierna', 'Hombro', 'Brazo'];
    const chips = groups.map((gr) => '<div style="' + pillChip(s.libFilter.group === gr) + '" data-tap="' + b(() => S.setLibFilter({ group: gr })) + '">' + (gr === 'todos' ? 'Todos' : gr) + '</div>').join('');
    const list = s.library.filter((l) => (s.libFilter.disc === 'todos' || l.disc === s.libFilter.disc) && (s.libFilter.group === 'todos' || l.group === s.libFilter.group))
      .map((l) => Card({ padding: '13px 15px' },
        '<div style="display:flex;align-items:center;gap:12px;cursor:pointer" data-tap="' + b(() => S.openDetail({ name: l.name, group: l.group, disc: l.disc, icon: l.icon })) + '">' +
        '<div style="width:40px;height:40px;border-radius:12px;background:var(--bg-inset);display:flex;align-items:center;justify-content:center;flex-shrink:0">' + icon(l.icon, { size: 20, color: 'var(--accent-primary)' }) + '</div>' +
        '<div style="flex:1;min-width:0"><div style="color:var(--text-primary);font-weight:600;font-size:15px">' + esc(l.name) + '</div><div style="font-size:12px;color:var(--text-tertiary)">' + esc(l.group) + ' · ' + (l.disc === 'gimnasio' ? 'Gimnasio' : 'Calistenia') + '</div></div>' +
        icon('chevron-right', { size: 18, color: 'var(--text-tertiary)' }) + '</div>')).join('');

    const discSelect = '<select data-change="' + b((e) => S.setLibFilter({ disc: e.target.value })) + '" style="width:100%;background:var(--bg-inset);border:1px solid var(--border-default);border-radius:12px;padding:11px 14px;color:var(--text-primary);font-size:14px;margin-bottom:12px">' +
      [['todos', 'Todas las disciplinas'], ['gimnasio', 'Gimnasio'], ['calistenia', 'Calistenia']].map(([v, l]) => '<option value="' + v + '"' + (s.libFilter.disc === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';

    return '<div style="padding:8px 18px 30px">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">' +
      IconButton({ name: 'arrow-left', variant: 'secondary', size: 'md', label: 'Volver', onClick: () => S.nav('home', 'home') }) +
      '<div style="font-family:var(--font-display);font-weight:700;font-size:20px;color:var(--text-primary)">Biblioteca</div></div>' +
      discSelect +
      '<div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:8px;margin-bottom:14px">' + chips + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:10px">' + list + '</div></div>';
  }

  function screenExerciseDetail(s) {
    const d = s.detailEx || { name: s.exercises[0].name, group: s.exercises[0].group, disc: s.exercises[0].disc, icon: s.exercises[0].icon };
    const instr = INSTR[d.name] || INSTR._default;
    const muscles = instr.muscles.map((m) => Badge({ tone: 'neutral', label: m })).join('');
    const steps = instr.steps.map((t, i) => '<div style="display:flex;gap:12px"><div style="width:26px;height:26px;border-radius:99px;background:var(--accent-primary-tint);color:var(--accent-primary);font-family:var(--font-mono);font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;flex-shrink:0">' + (i + 1) + '</div><div style="font-size:14px;color:var(--text-secondary);line-height:1.5;padding-top:2px">' + esc(t) + '</div></div>').join('');

    return '<div style="padding:8px 18px 30px">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">' +
      IconButton({ name: 'arrow-left', variant: 'secondary', size: 'md', label: 'Volver', onClick: () => S.setState((st) => ({ screen: st.prevScreen || 'home' })) }) +
      '<div style="flex:1"><div style="font-family:var(--font-display);font-weight:700;font-size:19px;color:var(--text-primary)">' + esc(d.name) + '</div><div style="font-size:12px;color:var(--text-tertiary)">' + esc(d.group) + ' · ' + (d.disc === 'gimnasio' ? 'Gimnasio' : 'Calistenia') + '</div></div></div>' +
      '<div style="position:relative;height:200px;border-radius:20px;background:var(--bg-inset);border:1px solid var(--border-subtle);overflow:hidden;display:flex;align-items:center;justify-content:center;margin-bottom:18px">' +
      '<div style="position:absolute;inset:0;background:repeating-linear-gradient(45deg,transparent,transparent 12px,rgba(255,255,255,.015) 12px,rgba(255,255,255,.015) 24px)"></div>' +
      icon(d.icon, { size: 64, color: 'var(--grey-5)' }) +
      '<div style="position:absolute;bottom:12px;left:12px;display:flex;align-items:center;gap:8px;background:rgba(0,0,0,.5);border-radius:99px;padding:6px 12px">' + icon('play', { size: 14, color: 'var(--accent-primary)' }) + '<span style="font-size:12px;color:var(--text-secondary)">Animación demostrativa</span></div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px">' + muscles + '</div>' +
      '<div style="font-family:var(--font-display);font-weight:600;font-size:16px;color:var(--text-primary);margin-bottom:12px">Ejecución</div>' +
      '<div style="display:flex;flex-direction:column;gap:12px;margin-bottom:20px">' + steps + '</div>' +
      '<div style="display:flex;gap:10px;background:var(--accent-primary-tint);border-radius:14px;padding:14px;margin-bottom:20px">' + icon('lightbulb', { size: 18, color: 'var(--accent-primary)', style: 'flex-shrink:0' }) + '<div style="font-size:13px;color:var(--text-primary);line-height:1.5">' + esc(instr.tips) + '</div></div>' +
      Button({ variant: 'secondary', size: 'lg', full: true, label: 'Añadir a una rutina', onClick: () => S.nav('routineEdit') }) + '</div>';
  }

  function screenRoutineEdit(s) {
    const rows = s.exercises.map((e, i) => Card({ padding: '14px 15px' },
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">' +
      '<div style="width:38px;height:38px;border-radius:11px;background:var(--bg-inset);display:flex;align-items:center;justify-content:center;flex-shrink:0">' + icon(e.icon, { size: 19, color: 'var(--accent-primary)' }) + '</div>' +
      '<div style="flex:1;min-width:0"><div style="font-weight:600;font-size:15px;color:var(--text-primary)">' + esc(e.name) + '</div><div style="font-size:12px;color:var(--text-tertiary)">' + esc(e.group) + ' · ' + e.sets.length + ' series</div></div>' +
      '<span data-tap="' + b(() => S.moveEx(i, -1)) + '" style="cursor:pointer;display:inline-flex">' + icon('chevron-up', { size: 18, color: 'var(--text-secondary)' }) + '</span>' +
      '<span data-tap="' + b(() => S.moveEx(i, 1)) + '" style="cursor:pointer;display:inline-flex">' + icon('chevron-down', { size: 18, color: 'var(--text-secondary)' }) + '</span>' +
      '<span data-tap="' + b(() => S.removeEx(i)) + '" style="cursor:pointer;display:inline-flex">' + icon('trash-2', { size: 17, color: 'var(--negative)' }) + '</span></div>' +
      '<div style="display:flex;gap:10px">' +
      '<div style="flex:1;background:var(--bg-inset);border-radius:12px;padding:9px 8px"><div style="text-align:center;font-size:10px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:6px">Lastre</div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between">' +
      '<span data-tap="' + b(() => S.editRep(i, 'weight', -2.5)) + '" style="width:26px;height:26px;padding:4px;border-radius:8px;background:var(--bg-elevated);color:var(--text-primary);cursor:pointer;box-sizing:border-box;display:inline-flex">' + icon('minus', { size: 18 }) + '</span>' +
      '<span style="font-family:var(--font-mono);font-size:14px;font-weight:700;color:var(--text-primary)">' + e.weight + ' kg</span>' +
      '<span data-tap="' + b(() => S.editRep(i, 'weight', 2.5)) + '" style="width:26px;height:26px;padding:4px;border-radius:8px;background:var(--accent-primary);color:var(--accent-primary-on);cursor:pointer;box-sizing:border-box;display:inline-flex">' + icon('plus', { size: 18 }) + '</span></div></div>' +
      '<div style="flex:1;background:var(--bg-inset);border-radius:12px;padding:9px 8px"><div style="text-align:center;font-size:10px;letter-spacing:.05em;text-transform:uppercase;color:var(--text-tertiary);margin-bottom:6px">Rango reps</div>' +
      '<div style="display:flex;align-items:center;justify-content:center;gap:6px">' +
      '<span data-tap="' + b(() => S.editRep(i, 'repMin', -1)) + '" style="width:24px;height:24px;padding:4px;border-radius:8px;background:var(--bg-elevated);color:var(--text-primary);cursor:pointer;box-sizing:border-box;display:inline-flex">' + icon('minus', { size: 16 }) + '</span>' +
      '<span style="font-family:var(--font-mono);font-size:14px;font-weight:700;color:var(--text-primary);min-width:44px;text-align:center">' + e.repMin + '-' + e.repMax + '</span>' +
      '<span data-tap="' + b(() => S.editRep(i, 'repMax', 1)) + '" style="width:24px;height:24px;padding:4px;border-radius:8px;background:var(--accent-primary);color:var(--accent-primary-on);cursor:pointer;box-sizing:border-box;display:inline-flex">' + icon('plus', { size: 16 }) + '</span></div></div>' +
      '</div>')).join('');

    return '<div style="padding:8px 18px 30px">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">' +
      IconButton({ name: 'arrow-left', variant: 'secondary', size: 'md', label: 'Volver', onClick: () => S.nav('home', 'home') }) +
      '<div style="flex:1"><div style="font-family:var(--font-display);font-weight:700;font-size:20px;color:var(--text-primary)">Editar rutina</div><div style="font-size:12px;color:var(--text-tertiary)">Empuje · Día 2</div></div></div>' +
      '<div style="font-size:13px;color:var(--text-secondary);margin:12px 0 14px;line-height:1.5">Ajusta lastre y rango de reps objetivo por ejercicio. La app sugiere subir carga al superar el rango.</div>' +
      '<div style="display:flex;flex-direction:column;gap:12px">' + rows + '</div>' +
      '<div style="display:flex;gap:10px;margin-top:16px">' +
      '<div style="flex:1">' + Button({ variant: 'secondary', size: 'lg', full: true, label: 'Añadir ejercicio', onClick: S.addExercise }) + '</div>' +
      '<div style="flex:1">' + Button({ variant: 'primary', size: 'lg', full: true, label: 'Guardar', onClick: () => S.nav('home', 'home') }) + '</div></div></div>';
  }

  function screenProfile(s) {
    const initial = (s.profile.name || '?').charAt(0).toUpperCase();
    const prefs = s.profile.prefs.map((p) => PREF_LABEL[p]).join(' · ');
    const planCardStyle = { border: '1px solid ' + (s.plan === 'free' ? 'var(--border-subtle)' : 'var(--accent-primary)'), boxShadow: s.plan === 'free' ? 'var(--shadow-card)' : 'var(--glow-accent)' };

    const planCard = Card({ style: planCardStyle },
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div><div style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-tertiary)">Tu plan</div><div style="font-family:var(--font-display);font-weight:700;font-size:22px;color:var(--text-primary)">' + PLAN_LABEL[s.plan] + '</div></div>' + Badge({ tone: 'accent', label: PLAN_LABEL[s.plan] }) + '</div>' +
      Button({ variant: 'primary', size: 'md', full: true, label: 'Ver planes y precios', onClick: () => S.nav('paywall') }));

    const profRows = Card({ padding: '4px 16px' },
      '<div style="display:flex;justify-content:space-between;padding:13px 0;border-bottom:1px solid var(--border-subtle)"><span style="color:var(--text-secondary);font-size:14px">Disciplina</span><span style="color:var(--text-primary);font-size:14px;font-weight:500">' + (s.profile.disciplina === 'gimnasio' ? 'Gimnasio' : 'Calistenia') + '</span></div>' +
      '<div style="display:flex;justify-content:space-between;padding:13px 0;border-bottom:1px solid var(--border-subtle)"><span style="color:var(--text-secondary);font-size:14px">Objetivo</span><span style="color:var(--text-primary);font-size:14px;font-weight:500">' + OBJ_LABEL[s.profile.objetivo] + '</span></div>' +
      '<div style="display:flex;justify-content:space-between;padding:13px 0;border-bottom:1px solid var(--border-subtle)"><span style="color:var(--text-secondary);font-size:14px">Peso</span><span style="font-family:var(--font-mono);color:var(--text-primary);font-size:14px;font-weight:600">' + s.profile.peso + ' → ' + s.profile.pesoObjetivo + ' kg</span></div>' +
      '<div style="display:flex;justify-content:space-between;padding:13px 0"><span style="color:var(--text-secondary);font-size:14px">Preferencias</span><span style="color:var(--text-primary);font-size:13px;font-weight:500;text-align:right;max-width:170px">' + esc(prefs) + '</span></div>');

    return '<div style="padding:8px 18px 30px">' +
      '<div style="display:flex;align-items:center;gap:14px;margin-bottom:20px">' +
      '<div style="width:56px;height:56px;border-radius:99px;background:var(--accent-primary-tint);display:flex;align-items:center;justify-content:center;font-family:var(--font-display);font-weight:700;font-size:22px;color:var(--accent-primary)">' + esc(initial) + '</div>' +
      '<div><div style="font-family:var(--font-display);font-weight:700;font-size:20px;color:var(--text-primary)">' + esc(s.profile.name) + '</div><div style="font-size:13px;color:var(--text-tertiary)">' + NIVEL_LABEL[s.profile.nivel] + ' · ' + s.profile.frecuencia + ' días/semana</div></div></div>' +
      planCard +
      '<div style="font-family:var(--font-display);font-weight:600;font-size:15px;color:var(--text-primary);margin:20px 0 12px">Perfil de entrenamiento</div>' + profRows +
      '<div style="margin-top:14px">' + Card({ padding: '16px' }, Switch({ checked: s.profile.nutricion, onChange: S.toggleNutrition, label: 'Módulo de nutrición' })) + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">' +
      Button({ variant: 'secondary', size: 'lg', full: true, label: 'Ver dieta y lista de la compra', onClick: () => S.nav('dietPlan') }) +
      Button({ variant: 'ghost', size: 'lg', full: true, label: 'Rehacer onboarding', onClick: () => S.setState({ screen: 'onboarding', obStep: 0 }) }) +
      (Sync && Sync.available ? Button({ variant: 'ghost', size: 'lg', full: true, label: 'Cerrar sesión', onClick: doSignOut }) : '') +
      '</div></div>';
  }

  function screenPaywall(s) {
    const yr = s.billing === 'annual';
    const plans = [
      { id: 'free', name: 'Free', price: '0', per: '', note: 'Para empezar en serio', feats: ['Registro de entrenamiento', 'Rutinas manuales', 'Biblioteca de ejercicios básica', 'Reportes de las últimas 4 semanas'] },
      { id: 'pro', name: 'Pro', price: yr ? '4,99' : '7,99', per: '€/mes', note: yr ? 'Facturado 59,88 €/año' : 'Facturado mensualmente', popular: true, feats: ['Progresión de carga automática', 'Generador de rutinas', 'Nutrición completa con score', 'Reportes ilimitados', 'Exportación de datos'] },
      { id: 'elite', name: 'Elite', price: yr ? '8,99' : '12,99', per: '€/mes', note: yr ? 'Facturado 107,88 €/año' : 'Facturado mensualmente', feats: ['Todo lo de Pro', 'Dietas personalizadas generadas', 'Lista de la compra automática', 'Análisis entreno-nutrición', 'Soporte prioritario'] },
    ];
    const cards = plans.map((p) => {
      const cardStyle = { border: '1px solid ' + (p.popular ? 'var(--accent-primary)' : 'var(--border-subtle)'), boxShadow: p.popular ? 'var(--glow-accent)' : 'var(--shadow-card)', background: p.popular ? 'var(--bg-card-hover)' : 'var(--bg-card)' };
      const priceColor = p.popular ? 'var(--accent-primary)' : 'var(--text-primary)';
      const ctaVariant = p.id === s.plan ? 'secondary' : (p.popular ? 'primary' : 'secondary');
      const ctaLabel = p.id === s.plan ? 'Plan actual' : (p.id === 'free' ? 'Continuar en Free' : 'Probar 7 días gratis');
      const feats = p.feats.map((f) => '<div style="display:flex;align-items:center;gap:9px">' + icon('check', { size: 16, color: 'var(--accent-primary)', style: 'flex-shrink:0' }) + '<span style="font-size:13px;color:var(--text-secondary)">' + esc(f) + '</span></div>').join('');
      return Card({ style: cardStyle },
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><div style="font-family:var(--font-display);font-weight:700;font-size:20px;color:var(--text-primary)">' + p.name + '</div>' + (p.popular ? Badge({ tone: 'accent', label: 'Más elegido' }) : '') + '</div>' +
        '<div style="display:flex;align-items:baseline;gap:4px;margin-bottom:2px"><span style="font-family:var(--font-mono);font-weight:700;font-size:32px;color:' + priceColor + '">' + p.price + '</span><span style="font-family:var(--font-mono);font-size:14px;color:var(--text-tertiary)">' + p.per + '</span></div>' +
        '<div style="font-size:12px;color:var(--text-tertiary);margin-bottom:14px">' + p.note + '</div>' +
        '<div style="display:flex;flex-direction:column;gap:9px;margin-bottom:16px">' + feats + '</div>' +
        Button({ variant: ctaVariant, size: 'lg', full: true, label: ctaLabel, onClick: () => S.choosePlan(p.id) }));
    }).join('');

    const saveBadge = yr ? '<div style="text-align:center;margin-bottom:16px">' + Badge({ tone: 'accent', label: 'Ahorra hasta un 38 % con el plan anual' }) + '</div>' : '';

    return '<div style="padding:8px 18px 30px">' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:18px">' +
      IconButton({ name: 'x', variant: 'secondary', size: 'md', label: 'Cerrar', onClick: () => S.nav('profile', 'profile') }) +
      '<div style="font-family:var(--font-display);font-weight:700;font-size:20px;color:var(--text-primary)">Elige tu plan</div></div>' +
      '<div style="display:flex;background:var(--bg-elevated);border-radius:99px;padding:4px;margin-bottom:8px">' +
      '<div style="' + pillTab(s.billing === 'monthly') + '" data-tap="' + b(() => S.setBilling('monthly')) + '">Mensual</div>' +
      '<div style="' + pillTab(s.billing === 'annual') + '" data-tap="' + b(() => S.setBilling('annual')) + '">Anual</div></div>' +
      saveBadge +
      '<div style="display:flex;flex-direction:column;gap:12px">' + cards + '</div>' +
      '<div style="text-align:center;font-size:12px;color:var(--text-tertiary);margin-top:16px;line-height:1.5">Prueba gratis de 7 días en Pro y Elite. Cancela cuando quieras.</div></div>';
  }

  // ============ render loop ============
  const SCREENS = {
    onboarding: screenOnboarding, home: screenHome, session: screenSession,
    nutrition: screenNutrition, dietPlan: screenDietPlan, reports: screenReports,
    library: screenLibrary, exerciseDetail: screenExerciseDetail,
    routineEdit: screenRoutineEdit, profile: screenProfile, paywall: screenPaywall,
  };

  const navItems = [
    { value: 'home', label: 'Entreno', icon: 'dumbbell' },
    { value: 'nutrition', label: 'Nutrición', icon: 'utensils' },
    { value: 'reports', label: 'Reportes', icon: 'chart-line' },
    { value: 'profile', label: 'Perfil', icon: 'user' },
  ];

  const screenEl = document.getElementById('screen');
  const navEl = document.getElementById('nav');
  const toastEl = document.getElementById('toast');

  let lastScreenKey = null;

  // ---------- brand mark (used on splash + auth) ----------
  function brandMark(size) {
    const s = size || 64;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 512 512" style="display:block">' +
      '<rect width="512" height="512" rx="112" fill="var(--bg-card)"/>' +
      '<g stroke="var(--accent-primary)" stroke-width="34" stroke-linecap="round" fill="none">' +
      '<line x1="150" y1="256" x2="362" y2="256"/><line x1="150" y1="196" x2="150" y2="316"/>' +
      '<line x1="362" y1="196" x2="362" y2="316"/><line x1="104" y1="222" x2="104" y2="290"/>' +
      '<line x1="408" y1="222" x2="408" y2="290"/></g></svg>';
  }

  // ---------- splash + auth ----------
  let authMode = 'login'; // 'login' | 'register'
  let authMounted = false;

  function renderSplash() {
    navEl.innerHTML = ''; toastEl.innerHTML = '';
    screenEl.innerHTML = '<div style="min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px">' +
      brandMark(72) +
      '<div style="font-family:var(--font-display);font-weight:700;font-size:22px;color:var(--text-primary);letter-spacing:-.02em">Rep-Eat</div>' +
      '<div style="font-size:13px;color:var(--text-tertiary)">Cargando…</div></div>';
  }

  const inputStyle = 'width:100%;background:var(--bg-inset);border:1px solid var(--border-default);border-radius:12px;padding:14px 14px;color:var(--text-primary);font-size:15px;font-family:var(--font-body);margin-bottom:12px;outline:none';

  // brand marks for the OAuth buttons (inline SVG)
  const GOOGLE_SVG = '<svg width="18" height="18" viewBox="0 0 48 48" style="flex-shrink:0"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.5 29.5 4.5 24 4.5 13.2 4.5 4.5 13.2 4.5 24S13.2 43.5 24 43.5 43.5 34.8 43.5 24c0-1.2-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.5 29.5 4.5 24 4.5 16.3 4.5 9.7 8.9 6.3 14.7z"/><path fill="#4CAF50" d="M24 43.5c5.4 0 10.3-2 13.9-5.3l-6.4-5.4c-2 1.5-4.6 2.4-7.5 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.6 39 16.3 43.5 24 43.5z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4.1 5.6l6.4 5.4c-.5.4 6.9-5 6.9-15 0-1.2-.1-2.3-.4-3.5z"/></svg>';
  const APPLE_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" style="flex-shrink:0"><path d="M17.05 12.53c-.02-2.02 1.65-2.99 1.73-3.04-.94-1.38-2.41-1.57-2.93-1.59-1.25-.13-2.44.73-3.07.73-.63 0-1.61-.71-2.65-.69-1.36.02-2.62.79-3.32 2.01-1.42 2.46-.36 6.1 1.02 8.09.67.98 1.47 2.08 2.53 2.04 1.02-.04 1.4-.66 2.63-.66 1.22 0 1.57.66 2.65.64 1.09-.02 1.79-1 2.46-1.98.77-1.13 1.09-2.23 1.11-2.29-.02-.01-2.13-.82-2.15-3.24zM15.03 6.29c.56-.68.94-1.62.83-2.56-.81.03-1.79.54-2.37 1.22-.52.6-.97 1.56-.85 2.48.9.07 1.83-.46 2.39-1.14z"/></svg>';
  const oauthBtnStyle = 'width:100%;display:flex;align-items:center;justify-content:center;gap:10px;padding:13px 16px;border-radius:12px;font-family:var(--font-body);font-weight:600;font-size:15px;cursor:pointer;transition:var(--transition-fast);margin-bottom:10px;background:var(--bg-elevated);border:1px solid var(--border-default);color:var(--text-primary)';

  function mountAuth() {
    authMounted = true; lastScreenKey = null;
    navEl.innerHTML = ''; toastEl.innerHTML = '';
    const isLogin = authMode === 'login';
    screenEl.innerHTML =
      '<div class="fadein" style="padding:36px 24px 40px;min-height:100%;display:flex;flex-direction:column;justify-content:center">' +
      '<div style="display:flex;flex-direction:column;align-items:center;margin-bottom:28px">' + brandMark(64) +
      '<div style="font-family:var(--font-display);font-weight:700;font-size:26px;color:var(--text-primary);letter-spacing:-.02em;margin-top:14px">Rep-Eat</div>' +
      '<div style="font-size:14px;color:var(--text-secondary);text-align:center;margin-top:6px;line-height:1.5">Registra tus series y tu nutrición.<br>Progresa con datos, no con suposiciones.</div></div>' +
      '<button type="button" id="auth-google" style="' + oauthBtnStyle + '">' + GOOGLE_SVG + '<span>Continuar con Google</span></button>' +
      '<button type="button" id="auth-apple" style="' + oauthBtnStyle + '">' + APPLE_SVG + '<span>Continuar con Apple</span></button>' +
      '<div style="display:flex;align-items:center;gap:12px;margin:14px 0 16px"><div style="flex:1;height:1px;background:var(--border-subtle)"></div><span style="font-size:12px;color:var(--text-tertiary)">o con email</span><div style="flex:1;height:1px;background:var(--border-subtle)"></div></div>' +
      '<form id="auth-form" autocomplete="on">' +
      (isLogin ? '' : '<input id="auth-name" type="text" placeholder="Nombre" autocomplete="name" style="' + inputStyle + '">') +
      '<input id="auth-email" type="email" placeholder="Email" autocomplete="email" required style="' + inputStyle + '">' +
      '<input id="auth-password" type="password" placeholder="Contraseña" autocomplete="' + (isLogin ? 'current-password' : 'new-password') + '" required minlength="6" style="' + inputStyle + '">' +
      '<div id="auth-msg" style="min-height:18px;font-size:13px;color:var(--negative);margin:2px 2px 12px;line-height:1.4"></div>' +
      '<button type="submit" id="auth-submit" class="btn btn--primary btn--lg btn--full"><span>' + (isLogin ? 'Entrar' : 'Crear cuenta') + '</span></button>' +
      '</form>' +
      '<div style="text-align:center;margin-top:18px;font-size:14px;color:var(--text-secondary)">' +
      (isLogin ? '¿No tienes cuenta? ' : '¿Ya tienes cuenta? ') +
      '<span id="auth-toggle" style="color:var(--accent-primary);cursor:pointer;font-weight:600">' + (isLogin ? 'Regístrate' : 'Inicia sesión') + '</span></div>' +
      '</div>';

    document.getElementById('auth-toggle').addEventListener('click', function () {
      authMode = isLogin ? 'register' : 'login';
      mountAuth();
    });
    document.getElementById('auth-form').addEventListener('submit', onAuthSubmit);
    document.getElementById('auth-google').addEventListener('click', function () { onOAuth('google'); });
    document.getElementById('auth-apple').addEventListener('click', function () { onOAuth('apple'); });
  }

  async function onOAuth(provider) {
    authMsg(''); authBusy(true, authMode === 'login' ? 'Entrar' : 'Crear cuenta');
    const btn = document.getElementById('auth-' + provider);
    if (btn) { btn.disabled = true; btn.style.opacity = '.6'; }
    try {
      const res = await Sync.signInWithProvider(provider);
      // on success the browser redirects away; we only reach here on failure
      if (!res.ok) {
        authBusy(false, authMode === 'login' ? 'Entrar' : 'Crear cuenta');
        if (btn) { btn.disabled = false; btn.style.opacity = '1'; }
        authMsg(translateAuthError(res.error));
      }
    } catch (e) {
      authBusy(false, authMode === 'login' ? 'Entrar' : 'Crear cuenta');
      if (btn) { btn.disabled = false; btn.style.opacity = '1'; }
      authMsg('No se pudo iniciar el proveedor. Inténtalo de nuevo.');
    }
  }

  function authMsg(text, tone) {
    const el = document.getElementById('auth-msg');
    if (el) { el.textContent = text || ''; el.style.color = tone === 'ok' ? 'var(--accent-primary)' : 'var(--negative)'; }
  }
  function authBusy(on, label) {
    const btn = document.getElementById('auth-submit');
    if (btn) { btn.disabled = !!on; btn.querySelector('span').textContent = on ? 'Un momento…' : label; }
  }

  async function onAuthSubmit(e) {
    e.preventDefault();
    const isLogin = authMode === 'login';
    const email = (document.getElementById('auth-email').value || '').trim();
    const password = document.getElementById('auth-password').value || '';
    const nameEl = document.getElementById('auth-name');
    const name = nameEl ? (nameEl.value || '').trim() : '';
    if (!email || password.length < 6) { authMsg('Introduce un email y una contraseña de al menos 6 caracteres.'); return; }
    authMsg(''); authBusy(true, isLogin ? 'Entrar' : 'Crear cuenta');
    try {
      const res = isLogin ? await Sync.signIn(email, password) : await Sync.signUp(email, password, name);
      if (!res.ok) { authBusy(false, isLogin ? 'Entrar' : 'Crear cuenta'); authMsg(translateAuthError(res.error)); return; }
      if (res.needsConfirmation) {
        authBusy(false, 'Crear cuenta');
        authMsg('Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.', 'ok');
        authMode = 'login';
        setTimeout(mountAuth, 1800);
        return;
      }
      await afterSignIn(res.session ? res.session.user : null);
    } catch (err) {
      authBusy(false, isLogin ? 'Entrar' : 'Crear cuenta');
      authMsg('No se pudo conectar. Inténtalo de nuevo.');
    }
  }

  function translateAuthError(msg) {
    const m = (msg || '').toLowerCase();
    if (m.includes('failed to fetch') || m.includes('load failed') || m.includes('network')) return 'Sin conexión con el servidor. Comprueba tu red e inténtalo de nuevo.';
    if (m.includes('provider is not enabled') || m.includes('unsupported provider')) return 'Ese proveedor aún no está configurado en Supabase.';
    if (m.includes('invalid login')) return 'Email o contraseña incorrectos.';
    if (m.includes('already registered') || m.includes('already been registered') || m.includes('user already')) return 'Ese email ya tiene una cuenta. Inicia sesión.';
    if (m.includes('email') && m.includes('confirm')) return 'Confirma tu email antes de entrar.';
    if (m.includes('password')) return 'La contraseña no cumple los requisitos (mínimo 6 caracteres).';
    if (m.includes('rate limit')) return 'Demasiados intentos. Espera un momento.';
    return msg || 'Algo salió mal.';
  }

  let hydrating = false;
  async function afterSignIn(user) {
    if (hydrating) return;
    hydrating = true;
    authMounted = false;
    S.setAuth('loading', user); // render() shows the splash while we load
    let frag = null;
    try { frag = await Sync.loadUserData(); } catch (e) { /* offline — use local cache */ }
    // strip OAuth tokens/code left in the URL after a provider redirect
    try { if (/[?#].*(code=|access_token=|error=)/.test(location.href)) history.replaceState({}, document.title, location.pathname); } catch (e) { /* ignore */ }
    S.hydrate(frag); // sets authStatus 'signedIn' and the initial screen
    hydrating = false;
  }

  async function doSignOut() {
    try { await Sync.signOut(); } catch (e) { /* ignore */ }
    authMode = 'login';
    S.signOutReset();
  }

  function render(s) {
    // auth gating — only when a Supabase backend is configured
    if (Sync && Sync.available && s.authStatus !== 'signedIn') {
      if (s.authStatus === 'loading') { renderSplash(); }
      else if (!authMounted) { mountAuth(); }
      return;
    }
    authMounted = false;

    U.resetHandlers();
    const fn = SCREENS[s.screen] || screenHome;
    // fade only on screen change (matches original key="{{ screen }}")
    const key = s.screen;
    const changed = key !== lastScreenKey;
    lastScreenKey = key;
    screenEl.innerHTML = '<div class="' + (changed ? 'fadein' : '') + '">' + fn(s) + '</div>';

    // bottom nav (only on main tabs)
    const showNav = ['home', 'nutrition', 'reports', 'profile'].includes(s.screen);
    navEl.innerHTML = showNav ? BottomNav({ items: navItems, active: s.tab, onChange: S.setTab }) : '';

    // toast
    toastEl.innerHTML = s.toast ? '<div style="position:absolute;left:16px;right:16px;bottom:88px;z-index:50">' + Toast({ tone: 'accent', label: s.toast }) + '</div>' : '';
  }

  // event delegation
  document.getElementById('app').addEventListener('click', function (e) {
    const t = e.target.closest('[data-tap]');
    if (t) { e.preventDefault(); U.callHandler(t.getAttribute('data-tap'), e); }
  });
  document.getElementById('app').addEventListener('change', function (e) {
    const t = e.target.closest('[data-change]');
    if (t) U.callHandler(t.getAttribute('data-change'), e);
  });

  function applyShortcut() {
    // honor manifest shortcuts (?screen=session|nutrition) on launch
    try {
      const q = new URLSearchParams(location.search).get('screen');
      if (q && SCREENS[q] && !S.getState().firstRun) {
        const tabFor = { home: 'home', nutrition: 'nutrition', reports: 'reports', profile: 'profile' };
        S.nav(q, tabFor[q] || S.getState().tab);
      }
    } catch (e) { /* ignore */ }
  }

  // ---------- boot ----------
  async function boot() {
    S.subscribe(render);
    if (Sync && Sync.available) {
      Sync.onAuth(function (event, session) {
        if (event === 'SIGNED_OUT') { authMode = 'login'; S.signOutReset(); return; }
        // fires after an OAuth (Google/Apple) redirect completes; email flow is
        // driven explicitly, so guard against loading twice.
        if (event === 'SIGNED_IN') {
          const st = S.getState().authStatus;
          if (st !== 'signedIn' && st !== 'loading' && !hydrating) { afterSignIn(session && session.user); }
        }
      });
      S.setAuth('loading', null);
      let res = { authed: false, user: null };
      try { res = await Sync.init(); } catch (e) { /* ignore */ }
      if (res.authed) {
        await afterSignIn(res.user);
        applyShortcut();
      } else if (S.getState().authStatus !== 'signedIn') {
        S.setState({ authStatus: 'signedOut', screen: 'auth' });
      }
    } else {
      // local-only mode (no backend configured): behave like the standalone PWA
      S.setState({ authStatus: 'signedIn' });
      applyShortcut();
      render(S.getState());
    }
  }

  boot();

  // expose for debugging
  window.__repeat = { Store: S, Sync: Sync };
})();
