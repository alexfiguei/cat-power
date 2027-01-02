const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
process.env.TZ = 'Europe/Lisbon';
const html = fs.readFileSync('index.html', 'utf8');
const source = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];
let now = Date.parse('2026-10-27T21:00:00Z');
class TestDate extends Date {
  constructor(...args) { super(...(args.length ? args : [now])); }
  static now() { return now; }
}
function app(storage = new Map(), flavor = 'cat') {
  const nodes = new Map(), listeners = {};
  const node = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { innerHTML: '', textContent: '', hidden: true, style: {}, classList: { add() {}, remove() {} }, setAttribute(name,value) { this[name]=value; }, showModal() { this.open=true; }, close() { this.open=false; } });
    return nodes.get(selector);
  };
  const control = { failStore: false, records: [], error: null, queries: [], availability: 0, energy: {}, energyQueries: [], energyErrors: [] };
  const plugin = {
    async checkHealthPermissions() { return {permissions: control.permissions || {READ_WORKOUTS:true,READ_HEART_RATE:vm.runInContext('!!S.hc.hr',context)}}; },
    async requestHealthPermissions() { control.permissionRequests=(control.permissionRequests||0)+1;return {permissions:control.requestedPermissions||control.permissions||{READ_WORKOUTS:true,READ_HEART_RATE:false}}; },
    async isHealthAvailable() { control.availability++; return { available: true }; },
    async queryWorkouts(query) { control.queries.push(query); if (control.error || (query.includeHeartRate&&control.hrError)) throw control.error||control.hrError; return { workouts: control.records }; },
    async queryAggregated(query) { control.energyQueries.push(query); if(control.energyErrors.includes(query.dataType))throw Error('permission denied');const value=control.energy[query.dataType]; return { aggregatedData: value==null?[]:[{value}] }; }
  };
  const context = {
    FLAV: flavor, APPNAME: 'Cat Power', URL, Date: TestDate, console, JSZip: require('jszip'), Uint8Array, ArrayBuffer,
    location: { hash: '', search: '' },
    document: { querySelector: node, getElementById: id => node('#'+id), querySelectorAll: () => [], addEventListener: (type, cb) => (listeners[type] ||= []).push(cb) },
    localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => { if (control.failStore) throw Error('quota'); storage.set(key, value); } },
    Capacitor: { isNativePlatform: () => true, Plugins: { HealthPlugin: plugin } },
    setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {}, scrollTo() {},
  };
  context.window = context;
  vm.createContext(context); vm.runInContext(fs.readFileSync('photo-gesture.js', 'utf8'),context); for(const file of ['spotify.js','load-guidance.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context); vm.runInContext(source, context);
  return { control, storage, nodes, read: code => vm.runInContext(code, context),
    click: (act, data = {}) => listeners.click.forEach(cb => cb({ target: { closest: selector => selector === '[data-act]' ? { dataset: { act, ...data } } : null } })),
    input: target => listeners.input.forEach(cb => cb({target})),
    change: target => listeners.change.forEach(cb => cb({target})),
    event: (kind, target, props={}) => (listeners[kind]||[]).forEach(cb => cb({target,...props})) };
}
function seedDraft(a) {
  a.read(`ui.code='A'; S.setup=true; const ex=exList('A')[0]; S.drafts.A={date:TODAY,t0:Date.parse('2026-10-27T20:00:00Z'),v:{[ex.id]:[{kg:20,r:10,done:true},{kg:22.5,r:8,done:true}]}}; save()`);
}
function workout(id = 'strength', overrides = {}) {
  return { id, sourceBundleId: 'com.sec.android.app.shealth', startDate: '2026-10-27T20:00:00Z', endDate: '2026-10-27T20:50:00Z', duration: 3000, calories: 310, workoutType: 'STRENGTH_TRAINING', heartRate: [{ bpm: 110 }, { bpm: 130 }], ...overrides };
}
(async () => {
  {
    const live=app();
    const display=delta=>JSON.parse(live.read(`JSON.stringify(liveWatchDisplay(${JSON.stringify({seen:true,active:true,age:2,seconds:75,bpm:112,...delta})}))`));
    assert.equal(display({})[0],'112 bpm · 1:17');
    assert.equal(display({bpm:0})[0],'— bpm · 1:17');
    assert.match(display({age:15})[1],/interrompido/);
    assert.match(display({active:false})[1],/terminado/);
    assert.match(display({seen:false})[1],/Começar/);
  }
  { const food=app();
  assert.equal(food.read('postContext().time'),'');
  assert.match(food.read('vRef()'),/Ainda sem hora de conclusão/);
  assert.equal(food.read('mealPlan(targets()).meals[4].t'),'21:00');
  for(const [time,group,at] of [['08:00','morning','08:00'],['11:00','lunch','11:00'],['15:00','snack','15:00'],['17:39','snack','17:39'],['19:59','snack','19:59'],['20:00','dinner','21:00'],['21:15','dinner','21:15'],['22:00','late','22:00'],['00:30','late','00:30']]){
    food.read(`S.nutrition={postTime:{d:TODAY,time:${JSON.stringify(time)}}}`);
    assert.equal(food.read('postSlot(postContext().time).group'),group);
    assert.equal(food.read('postSlot(postContext().time).at'),at);
    assert.ok(food.read('postOptions(mealPlan(targets())).length')>=3);
    assert.match(food.read('vRef()'),/Escolher esta refeição/);
    assert.equal(food.read('postPlan(mealPlan(targets())).T.k'),food.read('mealPlan(targets()).T.k'));
  }
  food.read(`S.nutrition={postTime:{d:TODAY,time:'17:39'}}`);
  const beforeFood=food.read('JSON.stringify({history:S.history,profile:S.profile,adj:S.adj})');
  const baseK=food.read('mealPlan(targets()).T.k'),snackK=food.read('mealPlan(targets()).meals[3].k'),choiceK=food.read('postOptions(mealPlan(targets()))[0].k');
  food.click('post-select',{id:'skyr'});
  assert.equal(food.read('postPlan(mealPlan(targets())).T.k'),baseK-snackK+choiceK);
  assert.match(food.read('vRef()'),/✓ Escolhida no plano de hoje/);
  assert.equal(food.read('postPlan(mealPlan(targets())).meals.length'),food.read('mealPlan(targets()).meals.length'));
  assert.equal(food.read('JSON.stringify({history:S.history,profile:S.profile,adj:S.adj})'),beforeFood);
  const persistedFood=app(food.storage);assert.match(persistedFood.read('vRef()'),/✓ Escolhida no plano de hoje/);
  food.read(`S.nutrition.postTime.d='2026-10-26'`);assert.equal(food.read('postContext().time'),'');
  food.read(`S.history=[{d:TODAY,t1:Date.parse('2026-10-27T20:55:00Z'),watch:{end:'2026-10-27T17:39:00Z'}}];S.nutrition={}`);
  assert.equal(food.read('postContext().time'),'17:39');assert.match(food.read('postContext().source'),/relógio/);
  food.read(`S.history[0].watch.end='invalid'`);assert.equal(food.read('postContext().time'),'20:55');
  food.read(`S.history.push({d:TODAY,t1:Date.parse('2026-10-28T00:30:00Z')})`);assert.equal(food.read('postContext().time'),'20:55');
  food.change({id:'post-time',value:'22:30',dataset:{}});assert.equal(food.read('postContext().time'),'22:30');
  assert.equal(food.read('postPlan(mealPlan(targets())).meals[5].t'),'Dia');
  food.click('post-auto');assert.equal(food.read('postContext().time'),'20:55');
  food.control.failStore=true;food.change({id:'post-time',value:'18:00',dataset:{}});assert.equal(food.read('postContext().time'),'20:55');
  food.control.failStore=false;food.click('post-open');assert.equal(food.read('ui.tab'),'refeicoes');
  for(const weight of [55,86,110]){food.read(`S.profile.w=${weight};S.nutrition={postTime:{d:TODAY,time:'17:39'}}`);assert.ok(food.read('postOptions(mealPlan(targets())).every(o=>o.k>0&&o.p>0&&o.it.every(i=>!i.includes("NaN")))'));}
  console.log('PASS: post-workout timing, 21h minimum dinner, watch/local/manual sources, stale/future exclusion, alternatives, replacement totals, persistence and failed saves.');
  }
  const a = app(); seedDraft(a);
  assert.equal(a.read(`saveWorkout('A')`), true);
  assert.equal(a.read('S.history.length'), 1);
  assert.equal(a.read('S.history[0].sets'), 2);
  assert.equal(a.read('S.history[0].vol'), 380);
  assert.match(a.nodes.get('#app').innerHTML, /Treino guardado com sucesso/);
  assert.match(a.nodes.get('#app').innerHTML, /✓ Série 2/);
  assert.doesNotMatch(a.nodes.get('#app').innerHTML, /data-act="done"|data-act="save"/);
  assert.equal(a.read(`saveWorkout('A')`), false);
  const reopened = app(a.storage);
  assert.match(reopened.nodes.get('#app').innerHTML, /Treino guardado com sucesso/);
  assert.equal(reopened.read('S.history.length'), 1);
  reopened.click('edit-saved', { code: 'A' });
  assert.equal(reopened.read('S.drafts.A.v[exList("A")[0].id][1].done'), true);
  assert.equal(reopened.read(`saveWorkout('A')`), true);
  assert.equal(reopened.read('S.history.length'), 1);
  const failed = app(); seedDraft(failed); failed.control.failStore = true;
  assert.equal(failed.read(`saveWorkout('A')`), false);
  assert.equal(failed.read('S.history.length'), 0);
  assert.equal(failed.read('S.drafts.A.v[exList("A")[0].id][1].kg'), 22.5);
  assert.match(failed.nodes.get('#toast').textContent, /Não foi possível guardar/);
  for (const flavor of ['cat', 'mary']) {
    const watch = app(new Map(), flavor);
    watch.read('S.setup=true; S.hc={on:true,hr:true}');
    watch.control.records = [workout()];
    await watch.read('syncWatch(TODAY,false)');
    assert.equal(watch.control.availability, 1);
    assert.equal(watch.read('S.history.length'), 1);
    assert.equal(watch.read('S.history[0].source'), 'watch');
    assert.equal(watch.read('S.sessions.length'), 0);
    assert.equal(watch.read('S.history[0].watch.hrAvg'), 120);
    assert.equal(watch.read('hStats(S.history[0]).kcal'), 310);
    assert.match(watch.read('vHist()'), /Registo importado do relógio/);
    await watch.read('syncWatch(TODAY,false)');
    assert.equal(watch.read('S.history.length'), 1);
    watch.control.records[0].calories = 330;
    await watch.read('syncWatch(TODAY,false)');
    assert.equal(watch.read('S.history[0].watch.kcal'), 330);
    seedDraft(watch);
    assert.equal(watch.read(`saveWorkout('A')`), true);
    assert.equal(watch.read('S.history.length'), 1);
    assert.equal(watch.read('S.history[0].code'), 'A');
    assert.equal(watch.read('S.history[0].watch.kcal'), 330);
    assert.equal(watch.read('S.history[0].sets'), 2);
    watch.control.records.push(workout('walk', { startDate: '2026-10-27T17:00:00Z', endDate: '2026-10-27T17:30:00Z', duration: 1800, workoutType: 'WALKING', calories: 90 }));
    await watch.read('syncWatch(TODAY,false)');
    assert.equal(watch.read('S.history.length'), 2);
    assert.equal(watch.read('hStats(S.history.find(h=>h.code==="A")).kcal'), 330);
    await watch.read('syncWatch(TODAY,false)');
    assert.equal(watch.read('S.history.length'), 2);
    const before = watch.read('JSON.stringify({history:S.history,logs:S.logs,drafts:S.drafts,watch:S.watch})');
    watch.control.records = [];
    await watch.read('syncWatch(TODAY,false)');
    assert.equal(watch.read('JSON.stringify({history:S.history,logs:S.logs,drafts:S.drafts,watch:S.watch})'), before);
    assert.equal(watch.read('S.hc.lastImport.found'), 0);
    watch.control.error = Error('Health Connect permission denied');
    await watch.read('syncWatch(TODAY,false)');
    assert.equal(watch.read('HC_BUSY'), false);
    assert.equal(watch.read('JSON.stringify({history:S.history,logs:S.logs,drafts:S.drafts,watch:S.watch})'), before);
  }
  const late = app(); seedDraft(late); late.read(`saveWorkout('A'); S.hc={on:true,hr:false}`);
  late.control.records = [workout()]; await late.read('syncWatch(TODAY,false)');
  assert.equal(late.read('S.history.length'), 1);
  assert.equal(late.read('S.history[0].watch.dur'), 50);
  assert.equal(late.control.queries[0].includeHeartRate, false);
  const invalid = app(); invalid.read('S.hc={on:true,hr:true}');
  invalid.control.records = [workout('future', { endDate: '2026-10-28T00:00:00Z' }), workout('invalid', { startDate: 'bad' })];
  await invalid.read('syncWatch(TODAY,false)'); assert.equal(invalid.read('S.history.length'), 0);
  invalid.control.records = [workout()]; invalid.control.failStore = true;
  await invalid.read('syncWatch(TODAY,false)'); assert.equal(invalid.read('S.history.length'), 0); assert.equal(invalid.read('HC_BUSY'), false);
  invalid.control.failStore = false;
  await invalid.read(`fetchWatch('2026-10-25')`);
  const q = invalid.control.queries.at(-1);
  assert.equal(Date.parse(q.endDate) - Date.parse(q.startDate), 25 * 3600000);
  const month = app(); month.read('S.hc={on:true,hr:true}');
  month.control.records = [
    workout('first-day', { startDate: '2026-09-28T09:00:00+01:00', endDate: '2026-09-28T10:00:00+01:00', title: 'Supino inclinado com halteres' }),
    workout('middle', { startDate: '2026-10-10T18:00:00+01:00', endDate: '2026-10-10T19:00:00+01:00' }),
    workout('too-old', { startDate: '2026-09-27T23:00:00+01:00', endDate: '2026-09-27T23:30:00+01:00' }),
    workout('today'),
  ];
  await month.read('syncWatch(TODAY,false)');
  assert.equal(month.control.queries[0].startDate, '2026-09-27T23:00:00.000Z');
  assert.equal(month.read('S.history.length'), 3);
  assert.equal(month.read('S.hc.lastImport.imported'), 3);
  assert.equal(month.read('ui.tab'), 'historico');
  assert.equal(month.read('S.history[0].d'), '2026-09-28');
  assert.equal(month.read('S.history[1].d'), '2026-10-10');
  assert.equal(month.read('S.history[2].d'), '2026-10-27');
  assert.equal(month.read('S.sessions.length'), 0);
  assert.match(month.read('vHoje()'), /03<\/b><small>sessões feitas/);
  assert.equal(month.read('imageExerciseIds(S.history[0])[0]'), 'sup_incl');
  assert.equal(month.read('imageExerciseIds(S.history[1]).length'), 0);
  assert.equal(month.read('S.history[0].ex.length'), 0);
  assert.match(month.read('vHist()'), /img\/sup_incl_0.jpg/);
  assert.match(month.read('vHist()'), /3 treinos encontrados nos últimos 30 dias/);
  assert.match(month.read('vHist()'), /—<\/b><small>peso levantado/);
  month.nodes.set('#chosen-image', { value: 'sup_incl' });
  const key = month.read('encodeURIComponent(historyKey(S.history[1]))');
  month.click('image-add', { select: 'chosen-image', record: key });
  assert.equal(month.read('S.history[1].imageExerciseIds[0]'), 'sup_incl');
  await month.read('syncWatch(TODAY,false)');
  assert.equal(month.read('S.history.length'), 3);
  assert.equal(month.read('S.hc.lastImport.imported'), 0);
  assert.equal(month.read('S.history[1].imageExerciseIds[0]'), 'sup_incl');
  month.control.records[0].title = '<img src=x onerror=alert(1)>';
  await month.read('syncWatch(TODAY,false)');
  assert.doesNotMatch(month.read('vHist()'), /<img src=x/);
  month.read("S.history.find(h=>h.d===TODAY).imageExerciseIds=['remada_peito']");
  seedDraft(month); month.read("saveWorkout('A')");
  assert.equal(month.read('S.history.length'), 3);
  assert.equal(month.read('savedToday("A").imageExerciseIds[0]'), 'remada_peito');
  month.click('edit-saved', { code: 'A' }); month.read("saveWorkout('A')");
  assert.equal(month.read('savedToday("A").imageExerciseIds[0]'), 'remada_peito');
  for (const id of JSON.parse(month.read('JSON.stringify(Object.keys(EXN))'))) {
    for (const position of [0, 1]) assert(fs.existsSync(`img/${id}_${position}.jpg`), `Exercise image missing: ${id}_${position}`);
  }
  const rotation=app();
  rotation.read(`S.sessions=[{d:TODAY,code:'D'}];S.history=[mkHist('2026-10-25','A',[],1,2),mkHist('2026-10-24','D',[],1,2)]`);
  assert.equal(rotation.read('suggested()'), 'B');
  function letter(html,code){return html.match(new RegExp('<button class="codebtn[^>]*data-c="'+code+'"[^>]*>[\\s\\S]*?</button>'))?.[0]||''}
  const initial=rotation.read('vHoje()');
  assert.match(letter(initial,'A'),/>Último</);
  assert.match(letter(initial,'B'),/training-today/);
  assert.match(letter(initial,'B'),/aria-pressed="true"/);
  assert.match(letter(initial,'B'),/>Treino de hoje</);
  rotation.click('code',{c:'D'});assert.equal(rotation.read('nextCode()'), 'B');
  assert.match(letter(rotation.read('vHoje()'),'B'),/>Treino de hoje</);
  assert.doesNotMatch(letter(rotation.read('vHoje()'),'D'),/training-today/);
  rotation.read(`S.history.push(mkHist(TODAY,'B',[],Date.now()-3600000,Date.now()-1))`);
  assert.equal(rotation.read('suggested()'), 'C');
  rotation.read('ui.manualChoice=false');
  const completedScreen=rotation.read('vHoje()');
  assert.match(letter(completedScreen,'B'),/>Feito hoje</);
  assert.match(letter(completedScreen,'C'),/>Próximo</);
  const overnight=app();
  overnight.read("TODAY='2026-10-26';S.history=[mkHist(TODAY,'B',[],1,2)];refreshTrainingDay()");
  assert.match(letter(overnight.read('vHoje()'),'C'),/>Treino de hoje</);
  assert.doesNotMatch(completedScreen,/class="codebtn[^"]*training-today/);
  const activeDay=app();
  seedDraft(activeDay);
  activeDay.read("S.history=[mkHist('2026-10-25','C',[],1,2)]");
  assert.match(letter(activeDay.read('vHoje()'),'A'),/training-today/);
  assert.match(activeDay.read('recommendationCard()'),/data-c="A"/);

  rotation.read(`S.history.push({...mkHist(TODAY,null,[],Date.now()-1000,Date.now()),source:'watch',watch:{id:'unknown',type:'STRENGTH_TRAINING',title:'Musculação'}})`);
  assert.equal(rotation.read('suggested()'), null);
  assert.doesNotMatch(rotation.read('vHoje()'),/class="codebtn[^"]*training-today/);
  assert.match(rotation.read('recommendationCard()'), /Falta identificar o último treino/);
  rotation.nodes.set('#classify', {value:'C'});
  rotation.click('rotation-save',{select:'classify',record:encodeURIComponent('watch:unknown')});
  assert.equal(rotation.read('suggested()'), 'D');
  assert.equal(rotation.read('S.history.at(-1).ex.length'),0);
  rotation.read(`S.history.push({...mkHist(TODAY,null,[],Date.now()-1,Date.now()),source:'watch',watch:{id:'walk',type:'WALKING'}})`);
  assert.equal(rotation.read('suggested()'),'D');
  rotation.read(`S.history=S.history.filter(h=>h.watch?.id!=='unknown')`);
  assert.equal(rotation.read('suggested()'),'C');
  rotation.read(`S.history=[{...mkHist(TODAY,null,[],Date.now()-1000,Date.now()),source:'watch',watch:{id:'named',type:'STRENGTH_TRAINING',title:'Treino D'}}]`);
  assert.equal(rotation.read('suggested()'),'A');
  rotation.read(`S.history[0].rotationCode='none'`);assert.equal(rotation.read('trainingHistory().length'),0);
  rotation.read(`S.history=[mkHist(TODAY,'C',[],Date.now()-3000,Date.now()-2000),mkHist(TODAY,'A',[],Date.now()-5000,Date.now()-4000)]`);
  assert.equal(rotation.read('suggested()'),'D');
  const report=app();report.read('S.hc={on:true,hr:true}');
  report.control.energy={'active-calories':629,'total-calories':629};
  report.control.records=[workout('report',{startDate:'2026-10-27T19:00:00Z',endDate:'2026-10-27T20:16:53Z',duration:4613,heartRate:[{timestamp:'2026-10-27T19:00:00Z',bpm:85},{timestamp:'2026-10-27T19:15:00Z',bpm:110},{timestamp:'2026-10-27T19:30:00Z',bpm:125},{timestamp:'2026-10-27T20:00:00Z',bpm:169},{timestamp:'2026-10-27T20:16:53Z',bpm:136},{timestamp:'2026-10-27T18:00:00Z',bpm:999}]})];
  await report.read('syncWatch(TODAY,false)');
  assert.equal(report.read('S.history[0].watch.durationSec'),4613);
  assert.equal(report.read('S.history[0].watch.hrAvg'),125);
  assert.equal(report.read('S.history[0].watch.hrMax'),169);
  assert.equal(report.read('S.history[0].watch.hr.length'),5);
  assert.match(report.read('watchDetails(S.history[0],0)'),/1:16:53/);
  assert.match(report.read('watchDetails(S.history[0],0)'),/629/);
  assert.match(report.read('heartChart(S.history[0],"qa")'),/<path d="M/);
  assert.doesNotMatch(report.read('heartChart(S.history[0],"qa")'),/NaN|undefined/);
  assert.deepEqual(Array.from(report.control.energyQueries[0].dataOrigins),['com.sec.android.app.shealth']);
  report.input({dataset:{hrRecord:encodeURIComponent('watch:com.sec.android.app.shealth:report'),output:'sample-output',cursor:'sample-cursor',duration:'4613'},value:'3'});
  assert.equal(report.nodes.get('#sample-output').textContent,'1:00:00 · 169 bpm');
  const dense=report.read('compactHeartRate(Array.from({length:24000},(_,i)=>[i,i===11111?200:100]),1800)');
  assert(dense.length<=1800);assert(dense.some(p=>p[1]===200));assert.equal(dense[0][0],0);assert.equal(dense.at(-1)[0],23999);
  report.control.energyErrors=['active-calories'];await report.read('syncWatch(TODAY,false)');
  assert.equal(report.read('S.history[0].watch.activeKcal'),629);
  assert.equal(report.read('S.history[0].watch.totalKcal'),629);
  const missing=app();missing.read('S.hc={on:true,hr:false}');missing.control.records=[workout('missing',{heartRate:[]})];await missing.read('syncWatch(TODAY,false)');
  assert.equal(missing.read('S.history[0].watch.activeKcal'),null);assert.equal(missing.read('S.history[0].watch.totalKcal'),null);
  assert.match(missing.read('watchDetails(S.history[0],0)'),/Não há leituras individuais/);
  const photoTarget = (id, data) => ({id, dataset:data, closest(selector){return selector==='[data-exercise-photo]'?this:null;}});
  const thumb=photoTarget('',{ex:'sup_incl',pos:'0'}),large=photoTarget('photo-large',{});
  const tap=(target,t)=>report.event('click',target,{detail:1,timeStamp:t,clientX:50,clientY:50});
  tap(thumb,100); assert.ok(!report.nodes.get('#photo-dialog')?.open);
  tap(thumb,900); assert.ok(!report.nodes.get('#photo-dialog')?.open);
  tap(thumb,1150); assert.equal(report.nodes.get('#photo-dialog').open,true);
  assert.equal(report.nodes.get('#photo-large').src,'img/sup_incl_0.jpg');
  tap(large,1400);assert.equal(report.nodes.get('#photo-large').style.width,'100%');
  tap(large,1580);assert.equal(report.nodes.get('#photo-large').style.width,'200%');
  report.click('photo-next');assert.equal(report.nodes.get('#photo-large').src,'img/sup_incl_1.jpg');
  report.click('photo-close');assert.equal(report.nodes.get('#photo-dialog').open,false);
  // Block rotation depends on actual exercise exposures, not calendar weeks or watch labels.
  const weekly=app();
  weekly.read('S.drafts={};S.start=TODAY');
  const machines = app();
  for (const item of JSON.parse(machines.read('JSON.stringify(novasMaquinas)'))) {
    machines.read(`ui.code='${item.code}'; S.drafts={}; S.start=TODAY`);
    machines.click('variant', {slot:String(item.slot),target:item.id});
    assert.equal(machines.read(`exList('${item.code}')[${item.slot}].id`), item.id);
    machines.read(`S.drafts['${item.code}'].v['${item.id}']=[{r:8,kg:10,done:true}]`);
    machines.click('variant',{slot:String(item.slot)});
    assert.equal(machines.read(`exList('${item.code}')[${item.slot}].id`),item.id);
    assert.ok(machines.read(`Array.from({length:25},(_,w)=>exList('${item.code}',w)[${item.slot}].id).includes('${item.id}')`));
  }
  assert.match(machines.read('vPlano()'),/Novas máquinas de hipertrofia/);
  const previewBefore=weekly.read('JSON.stringify(S)');
  for(const code of ['A','B','C','D']){
    const weeks=Array.from({length:11},(_,week)=>JSON.parse(weekly.read(`JSON.stringify(exList('${code}',${week}))`)));
    for(let w=1;w<weeks.length;w++){
      assert.notDeepEqual(weeks[w].map(e=>e.id),weeks[w-1].map(e=>e.id));
      weeks[w].forEach((ex,i)=>{
        assert.equal(ex.muscle,weeks[0][i].muscle);
        assert.equal(ex.sets,weeks[0][i].sets);
        for(const pos of [0,1])assert.ok(fs.existsSync(`img/${ex.id}_${pos}.jpg`),ex.id+' has photos');
      });
    }
    assert.notEqual(weeks[0][0].id,weeks[1][0].id,'compound changes weekly');
    assert.notEqual(weeks[1][0].id,weeks[2][0].id,'compound changes in week 3');
  }
  assert.equal(weekly.read('JSON.stringify(S)'),previewBefore,'previews do not mutate data');
  weekly.read('S.start="2026-10-20"');
  assert.equal(weekly.read('cycleWeek()'),2);
  assert.equal(weekly.read('exList("A")[4].id'),'elev_lat');
  weekly.read('S.start="2026-10-21"');assert.equal(weekly.read('cycleWeek()'),1);
  weekly.read('S.start="2026-10-20"');
  // Upgrade empty old drafts immediately; keep every identity if entries exist.
  weekly.read(`S.drafts.A={date:TODAY,v:{},ids:exList('A',0).map(e=>e.id)}`);
  assert.equal(weekly.read('draft("A").ids[4]'),'elev_lat');
  weekly.read(`S.drafts.A={date:TODAY,v:{sup_incl_maq:[{kg:20,r:8,done:true}]},ids:exList('A',0).map(e=>e.id)}`);
  assert.equal(weekly.read('draft("A").ids[4]'),'elev_lat_maq');
  const pinned=weekly.read('JSON.stringify(S.drafts.A)');
  weekly.read('ui.tab="plano";render()');
  weekly.change({id:'plan-week',value:'3',dataset:{}});
  assert.match(weekly.nodes.get('#app').innerHTML,/Semana 5 de 5/);
  assert.match(weekly.nodes.get('#app').innerHTML,/2×6–10/);
  assert.equal(weekly.read('JSON.stringify(S.drafts.A)'),pinned);
  assert.equal(weekly.read('cycleWeek()'),2);
  assert.equal(weekly.read('exList("A")[4].id'),'elev_lat_maq');
  weekly.change({id:'plan-week',value:'4',dataset:{}});
  assert.match(weekly.nodes.get('#app').innerHTML,/Semana 1 de 5 · ciclo 2/);
  // Manual substitutions survive reload; a new exercise never inherits another's load.
  const manual=app();manual.read(`S.setup=true;ui.code='A';S.start='2026-10-20';S.drafts={};draft('A')`);
  manual.click('variant',{slot:'4'});const chosen=manual.read('exList("A")[4].id');
  assert.equal(app(manual.storage).read('exList("A")[4].id'),chosen);
  manual.read(`S.logs.elev_lat_maq=[{d:TODAY,sets:[{kg:40,r:12}],rir:2}]`);
  assert.equal(manual.read('sugg(exList("A",1)[4])'),null);
  // The separate Mary plan retains exposure blocks and comparable plateau rules.
  const adaptive=app(new Map(),'mary');
  const first=adaptive.read('exList("A")[0].id');
  adaptive.read('S.drafts={};S.start="2025-01-01"');
  assert.equal(adaptive.read('exList("A")[0].id'),first);
  adaptive.read(`S.history=Array.from({length:6},(_,i)=>({d:'2026-10-'+String(i+1).padStart(2,'0'),code:'A',ex:[{id:'${first}',sets:[{kg:20,r:8+i}]}]}));S.drafts={}`);
  assert.notEqual(adaptive.read('exList("A")[0].id'),first);
  adaptive.read(`S.drafts={};S.history=Array.from({length:3},(_,i)=>({d:'2026-10-'+String(i+1).padStart(2,'0'),code:'A',ex:[{id:'${first}',rir:2,sets:Array.from({length:SESS.A.ex[0].sets},()=>({kg:20,r:8}))}]}))`);
  assert.equal(adaptive.read('variantChoice("A",0).changed'),true);
  adaptive.read('S.history[2].readiness="tired"');
  assert.equal(adaptive.read('variantChoice("A",0).changed'),undefined);
  // Effort and drafts survive save/reload/edit, and failure does not recommend more load.
  const effort=app();seedDraft(effort);const eid=effort.read('exList("A")[0].id');
  effort.change({id:'readiness',value:'tired',dataset:{}});
  effort.change({id:'',value:'0',dataset:{rir:eid}});
  assert.equal(effort.read(`coachPlan(exList('A')[0],null,false,2,[{kg:20,r:20,done:true}])[1].kg`),20);
  assert.equal(effort.read(`saveWorkout('A')`),true);
  assert.equal(effort.read('S.history[0].ex[0].rir'),0);
  assert.equal(effort.read('S.history[0].readiness'),'tired');
  const effortReload=app(effort.storage);effortReload.click('edit-saved',{code:'A'});
  assert.equal(effortReload.read('S.drafts.A.rir[exList("A")[0].id]'),0);
  assert.equal(effortReload.read('S.drafts.A.readiness'),'tired');
  const notLost=effortReload.read('JSON.stringify(S.drafts.A.v)');effortReload.click('variant',{slot:'0'});
  assert.equal(effortReload.read('JSON.stringify(S.drafts.A.v)'),notLost);
  effortReload.change({id:'readiness',value:'pain',dataset:{}});
  assert.equal(effortReload.read(`coachPlan(exList('A')[0],sugg(exList('A')[0]),false,2,[]).every(x=>x===null)`),true);
  const progress=app();progress.read(`S.logs.sup_incl_maq=[{d:'2026-10-26',rir:2,sets:Array.from({length:4},()=>({kg:20,r:10}))}]`);
  assert.equal(progress.read('sugg(exList("A")[0]).hit'),true);
  progress.read('S.logs.sup_incl_maq[0].rir=0');assert.equal(progress.read('sugg(exList("A")[0]).hit'),false);
  const personal=app();seedDraft(personal);
  const id=personal.read("exList('A')[0].id");
  personal.change({id:'',value:'Prensa 4',dataset:{station:id}});
  personal.read(`const exercise=exList('A')[0],day=draft('A'),station=currentStation(exercise,day);
    const full=Array.from({length:exercise.sets},()=>({kg:30,r:exercise.reps[1],done:true}));
    const one={d:'2026-10-19',rir:2,sets:full,station,readiness:'normal'};
    const two={...one,d:'2026-10-12'};
    const signal=(rows,logs,rest=false)=>loadGuidance(exercise,day,rows,logs,station,TODAY,rest);`);
  assert.equal(personal.read('signal([],[one]).tone'),'neutral');
  assert.equal(personal.read('signal([],[one,two]).tone'),'green');
  assert.equal(personal.read('signal([],[one,{...two,station:"Outra"}]).tone'),'neutral');
  assert.equal(personal.read('signal([],[one,two],true).tone'),'red');
  assert.equal(personal.read('signal([{kg:20,r:1,done:true}],[one,two]).tone'),'red');
  personal.change({id:'',value:'2',dataset:{rir:id}});
  assert.equal(personal.read("loadGuidance(exercise,draft('A'),full,[one],station,TODAY,false).tone"),'green');
  personal.change({id:'',value:'pain',dataset:{condition:id}});
  assert.equal(personal.read("loadGuidance(exercise,draft('A'),full,[one,two],station,TODAY,false).kg"),null);
  assert.match(personal.read('vHoje()'),/data-tone="red"/);
  personal.nodes.get('#spotify-url') || personal.read("document.getElementById('spotify-url')");
  personal.nodes.get('#spotify-url').value='spotify:playlist:1234567890123456789012';
  personal.click('spotify-save');assert.match(app(personal.storage).read('spotifyCard()'),/open.spotify.com\/playlist\/1234567890123456789012/);
  personal.read("saveWorkout('A')");personal.click('edit-saved',{code:'A'});
  assert.equal(personal.read("currentStation(exercise,draft('A'))"),'Prensa 4');
  assert.equal(personal.read("draft('A').condition[exercise.id]"),'pain');
  // Nutrition reviews need repeat measurements, adherence, a bounded step and a 14-day cooldown.
  const food=app();assert.equal(food.read('nutritionReview().delta'),0);
  food.read(`S.weights=['2026-10-12','2026-10-14','2026-10-17','2026-10-20','2026-10-23','2026-10-25','2026-10-27'].map(d=>({d,kg:86}));S.profile.goal='ganhar'`);
  assert.equal(food.read('nutritionReview().delta'),150);
  food.nodes.set('#food-adherence',{checked:false});food.click('nutrition-apply');assert.equal(food.read('S.adj'),0);
  food.nodes.set('#food-adherence',{checked:true});food.click('nutrition-apply');assert.equal(food.read('S.adj'),150);
  assert.equal(food.read('nutritionReview().delta'),0);food.click('nutrition-apply');assert.equal(food.read('S.adj'),150);
  assert.equal(app(food.storage).read('nutritionReview().delta'),0);
  food.read('S.nutrition={};S.adj=600');assert.equal(food.read('nutritionReview().delta'),0);
  food.read('S.adj=0;S.weights=S.weights.slice(-3)');assert.equal(food.read('nutritionReview().delta'),0);
  // Completing the final prescribed set stops rest, including reduced-volume plans and extra logged sets.
  for(const flavor of ['cat','mary'])for(const mode of ['normal','tired','deload']){
    const timer=app(new Map(),flavor);timer.read(`S.setup=true;ui.code='B';S.start=${mode==='deload'?"'2026-09-29'":"TODAY"};const d=draft('B');d.readiness='${mode==='tired'?'tired':'normal'}';exList('B').forEach(ex=>{d.v[ex.id]=Array.from({length:plannedSets(ex,d)},()=>({kg:15,r:12,done:true}))});const last=exList('B').at(-1);d.v[last.id].at(-1).done=false;save()`);
    const id=timer.read('exList("B").at(-1).id'),k=timer.read('S.drafts.B.v[exList("B").at(-1).id].length-1');
    timer.read('startTimer(60)');assert.equal(timer.nodes.get('#timer').hidden,false);
    timer.click('done',{ex:id,k:String(k),rest:'60'});
    assert.equal(timer.read('workoutComplete("B")'),true);assert.equal(timer.read('T.id'),null);assert.equal(timer.nodes.get('#timer').hidden,true);
    assert.match(timer.nodes.get('#app').innerHTML,/Todas as séries concluídas/);
    timer.read('tick()');assert.equal(timer.nodes.get('#timer').hidden,true);
    timer.click('done',{ex:id,k:String(k),rest:'60'});assert.equal(timer.read('workoutComplete("B")'),false);
    timer.read('startTimer(60)');assert.equal(timer.nodes.get('#timer').hidden,false);
    timer.read('saveWorkout("B")');assert.equal(timer.nodes.get('#timer').hidden,true);assert.equal(timer.read('T.code'),null);
  }
  const revoked=app();revoked.read('S.setup=true;S.hc={on:true,hr:true}');revoked.control.permissions={READ_WORKOUTS:false};
  await revoked.read('syncWatch(TODAY,false)');assert.equal(revoked.control.permissionRequests,1);assert.equal(revoked.control.queries.length,0);assert.equal(revoked.read('HC_BUSY'),false);
  assert.match(revoked.read('vHoje()'),/Falta autorizar/);assert.match(revoked.read('vWatchEu()'),/Falta autorizar/);
  revoked.control.requestedPermissions={READ_WORKOUTS:true,READ_HEART_RATE:false};revoked.control.records=[workout()];await revoked.read('syncWatch(TODAY,false)');assert.equal(revoked.read('S.history.length'),1);
  const hrFailure=app();hrFailure.read('S.setup=true;S.hc={on:true,hr:true}');hrFailure.control.hrError=Error('HR read failed');hrFailure.control.records=[workout()];
  await hrFailure.read('syncWatch(TODAY,false)');assert.equal(hrFailure.read('S.history.length'),1);assert.equal(hrFailure.control.queries.length,2);assert.equal(hrFailure.control.queries[1].includeHeartRate,false);assert.match(hrFailure.read('vHist()'),/sem frequência cardíaca/);
  const empty=app();empty.read('S.setup=true;S.hc={on:true,hr:false}');await empty.read('syncWatch(TODAY,false)');assert.match(empty.read('vHoje()'),/Isto não significa/);assert.equal(empty.read('!!S.hc.monthImported'),false);
  assert.equal(empty.read('S.hc.lastImport.read.received'),0);
  empty.control.records=[workout('bad-date',{startDate:'invalid'}),workout('future',{endDate:'2026-10-28T10:00:00Z'}),workout('old',{startDate:'2026-08-01T10:00:00Z',endDate:'2026-08-01T11:00:00Z'})];await empty.read('syncWatch(TODAY,false)');
  assert.equal(empty.read('S.hc.lastImport.read.received'),3);assert.equal(empty.read('S.hc.lastImport.read.invalid'),1);assert.equal(empty.read('S.hc.lastImport.read.unfinished'),1);assert.equal(empty.read('S.hc.lastImport.read.outside'),1);
  assert.match(empty.read('vHoje()'),/não os aceitou/);assert.doesNotMatch(empty.read('vHoje()'),/devolveu 0/);assert.match(empty.read('vHoje()'),/Registos recebidos: 3/);

  const exact=app();seedDraft(exact);exact.read('saveWorkout("A");S.hc={on:true,hr:false}');
  assert.equal(exact.read('hStats(S.history[0]).kcal'),null);assert.match(exact.read('savedWorkoutCard(S.history[0])'),/Aguarda relógio/);
  exact.control.records=[workout('exact',{duration:3746,startDate:'2026-10-27T19:47:34Z',endDate:'2026-10-27T20:50:00Z',calories:520})];exact.control.energy={'active-calories':463,'total-calories':520};await exact.read('syncWatch(TODAY,false)');
  assert.equal(exact.read('S.history.length'),1);assert.equal(exact.read('hStats(S.history[0]).kcal'),463);assert.equal(exact.read('hStats(S.history[0]).durationSec'),3746);
  assert.match(exact.read('savedWorkoutCard(S.history[0])'),/1:02:26/);assert.match(exact.read('savedWorkoutCard(S.history[0])'),/463/);assert.match(exact.read('savedWorkoutCard(S.history[0])'),/kcal ativas/);
  assert.match(exact.read('watchDetails(S.history[0],0)'),/520/);
  const samsung=app();samsung.read('S.setup=true;S.hc.on=false');
  const csv=['com.samsung.shealth.exercise,version', 'com.samsung.health.exercise.datauuid,com.samsung.health.exercise.start_time,com.samsung.health.exercise.end_time,com.samsung.health.exercise.time_offset,com.samsung.health.exercise.duration,com.samsung.health.exercise.exercise_type,total_calorie,com.samsung.health.exercise.mean_heart_rate,com.samsung.health.exercise.max_heart_rate', 'test-id,2026-10-27 19:47:34.000,2026-10-27 20:50:03.000,UTC+0000,3746000,15002,463,118,145','old-id,2026-08-01 10:00:00,2026-08-01 11:00:00,UTC+0100,3600000,15002,100,100,130','invalid,not-a-date,2026-10-27 20:50:03,UTC+0000,3746000,15002,100,100,130'].join('\n');
  const result=samsung.read(`parseSamsung(${JSON.stringify(csv)})`);assert.equal(result.workouts.length,1);assert.equal(result.rejected,1);assert.equal(result.workouts[0].durationSec,3746);assert.equal(result.workouts[0].totalKcal,463);assert.equal(result.workouts[0].hrAvg,118);assert.equal(result.workouts[0].hrMax,145);assert.equal(result.workouts[0].start,'2026-10-27T19:47:34.000Z');
  assert.equal(samsung.read(`samsungTime('2026-10-27 20:00:00','3600000')`),Date.parse('2026-10-27T19:00:00Z'));
  seedDraft(samsung);samsung.read('saveWorkout("A")');samsung.read(`SAMSUNG_PREVIEW=parseSamsung(${JSON.stringify(csv)});importSamsung()`);assert.equal(samsung.read('S.history.length'),1);assert.equal(samsung.read('S.history[0].watch.kcal'),463);assert.equal(samsung.read('S.history[0].sets'),2);assert.match(samsung.read('savedWorkoutCard(S.history[0])'),/1:02:26/);
  samsung.read(`SAMSUNG_PREVIEW=parseSamsung(${JSON.stringify(csv)});importSamsung()`);assert.equal(samsung.read('S.history.length'),1);
  samsung.control.records=[workout('hc-id',{startDate:'2026-10-27T19:47:34Z',endDate:'2026-10-27T20:50:03Z',duration:3746})];samsung.read('S.hc={on:true,hr:false}');await samsung.read('syncWatch(TODAY,false)');assert.equal(samsung.read('S.history.length'),1);
  assert.throws(()=>samsung.read(`parseSamsung('not,a,workout\\n1,2,3')`),/ficheiro de exercícios/);
  const zipApp=app();zipApp.read('S.setup=true');const zip=new (require('jszip'))();zip.file('Samsung Health/com.samsung.shealth.exercise.20261029.csv',csv);zip.file('Samsung Health/com.samsung.shealth.exercise.hr_zone.20261029.csv','irrelevant');const bytes=await zip.generateAsync({type:'uint8array'});zipApp.read(`globalThis.syntheticCsv=${JSON.stringify(csv)}`);zipApp.read(`globalThis.zipBytes=Uint8Array.from(${JSON.stringify(Array.from(bytes))})`);
  await zipApp.read(`selectSamsungFile({name:'export.csv',size:syntheticCsv.length,text:async()=>syntheticCsv})`);assert.equal(zipApp.read('SAMSUNG_PREVIEW.workouts.length'),1);
  await zipApp.read(`selectSamsungFile({name:'export.zip',size:zipBytes.length,arrayBuffer:async()=>zipBytes})`);assert.equal(zipApp.read('SAMSUNG_PREVIEW.workouts.length'),1);
  await zipApp.read(`selectSamsungFile({name:'wrong.csv',size:10,text:async()=>'wrong,data'})`);assert.equal(zipApp.read('SAMSUNG_PREVIEW'),null);assert.match(zipApp.read('vHist()'),/Não foi encontrado o ficheiro/);
  const picker=app();picker.read('S.hc={on:true,hr:false}');picker.event('click',{id:'samsung-file'});assert.equal(picker.read('SAMSUNG_PICKER'),true);const before=picker.nodes.get('#app').innerHTML;picker.read('autoWatch();render()');assert.equal(picker.control.queries.length,0);assert.equal(picker.nodes.get('#app').innerHTML,before);picker.event('cancel',{id:'samsung-file'});assert.equal(picker.read('SAMSUNG_PICKER'),false);
  console.log('PASS: Samsung CSV import, timezone, 30-day window, invalid rows, match and duplicate prevention. Synthetic data only.');
  console.log('PASS: final-set timer stop, reduced-volume plans, undo/save cleanup; permission refresh/re-request, HR fallback, persistent empty/error guidance; exact imported summary and separate active/total calories.');
  const originalNow=now;
  const snapshots=[];
  for(const date of ['2026-11-14','2026-11-21','2026-11-28','2026-12-05','2026-12-12','2026-12-19','2026-12-26','2027-01-02','2027-01-09']){
    now=Date.parse(date+'T12:00:00Z');
    const edition=app();
    edition.read("S.start='2026-10-20';S.drafts={}");
    const before=edition.read('JSON.stringify(S)');
    const plans=JSON.parse(edition.read("JSON.stringify(['A','B','C','D'].map(c=>exList(c)))"));
    snapshots.push(plans);
    plans.forEach(plan=>{
      assert.equal(new Set(plan.map(e=>e.id)).size,plan.length);
      plan.forEach(e=>{
        assert.ok(e.cues.length>0 && e.sets>0 && e.rest>0,e.id);
        for(const pos of [0,1])assert.ok(fs.statSync('img/'+e.id+'_'+pos+'.jpg').size>1000);
      });
    });
    assert.equal(edition.read('JSON.stringify(S)'),before);
    assert.equal(edition.read('hypertrophyEdition(TODAY).date'),date);
    edition.read("S.drafts.A={date:TODAY,v:{remada_peito:[{r:8,kg:20,done:true}]},ids:SESS.A.ex.map(s=>s.v[0].id)}");
    assert.equal(edition.read("exList('A')[1].id"),'remada_peito');
    const pinned=edition.read('JSON.stringify(S.drafts.A)');
    edition.read('ui.planWeekOffset=1;vPlano()');
    assert.equal(edition.read('JSON.stringify(S.drafts.A)'),pinned);
  }
  assert.equal(snapshots[0][0][0].id,'sup_incl_maq');
  assert.equal(snapshots[0][0][0].id,snapshots[1][0][0].id);
  assert.equal(snapshots[0][0][2].id,snapshots[1][0][2].id);
  assert.equal(snapshots[0][1][3].id,snapshots[1][1][3].id);
  assert.equal(snapshots[0][0][1].id,'remada_alta_alavanca');
  assert.equal(snapshots[1][0][1].id,'remada_cabo');
  assert.equal(snapshots[0][1][0].id,'prensa_pes_proximos');
  assert.equal(snapshots[1][1][0].id,'smith_squat');
  assert.equal(snapshots[0][2][0].id,'press_declinado_maq');
  assert.equal(snapshots[1][2][0].id,'chest_press_incl');
  assert.equal(snapshots[2][0][1].id,'remada_maq');
  assert.equal(snapshots[2][1][0].id,'leg_press');
  assert.equal(snapshots[2][2][0].id,'chest_press');
  for(const [code,slot] of [[0,0],[0,2],[1,3]])
    assert.equal(snapshots[2][code][slot].id,snapshots[1][code][slot].id);
  now=Date.parse('2026-11-21T12:00:00Z');
  const nextEdition=app();
  nextEdition.read("S.start='2026-10-20';S.drafts={}");
  const beforePreview=nextEdition.read('JSON.stringify(S)');
  assert.equal(nextEdition.read("exList('A',trainingWeekIndex()+1)[1].id"),'remada_maq');
  assert.equal(nextEdition.read("exList('B',trainingWeekIndex()+1)[0].id"),'leg_press');
  assert.equal(nextEdition.read("exList('C',trainingWeekIndex()+1)[0].id"),'chest_press');
  assert.equal(nextEdition.read('JSON.stringify(S)'),beforePreview);
  const editions=JSON.parse(nextEdition.read('JSON.stringify(HYPERTROPHY_EDITIONS)'));
  assert.equal(new Set(editions.map(e=>e.date)).size,editions.length);
  assert.deepEqual(editions.map(e=>e.date),editions.map(e=>e.date).sort());
  assert.equal(nextEdition.read("hypertrophyEdition('2026-11-27').date"),'2026-11-21');
  assert.equal(nextEdition.read("hypertrophyEdition('2026-11-28').date"),'2026-11-28');
  for(const i of [3,4,5,6,7,8]){
    for(const [code,slot] of [[0,0],[0,2],[1,3]])
      assert.equal(snapshots[i][code][slot].id,snapshots[2][code][slot].id);
  }
  assert.equal(snapshots[3][0][1].id,'remada_peito');
  assert.equal(snapshots[3][1][0].id,'prensa_pes_proximos');
  assert.equal(snapshots[3][2][0].id,'chest_press_incl');
  assert.equal(snapshots[4][0][1].id,'remada_alta_alavanca');
  assert.equal(snapshots[4][1][0].id,'leg_press');
  assert.equal(snapshots[4][2][0].id,'press_declinado_maq');
  now=Date.parse('2026-12-05T12:00:00Z');
  const december=app();
  december.read("S.start='2026-10-20';S.drafts={}");
  const decemberState=december.read('JSON.stringify(S)');
  for(const [code,slot,id] of [['A',1,'remada_alta_alavanca'],['B',0,'leg_press'],['C',0,'press_declinado_maq']])
    assert.equal(december.read(`exList('${code}',trainingWeekIndex()+1)[${slot}].id`),id);
  assert.equal(december.read('JSON.stringify(S)'),decemberState);
  assert.equal(december.read("hypertrophyEdition('2026-12-04').date"),'2026-11-28');
  assert.equal(december.read("hypertrophyEdition('2026-12-11').date"),'2026-12-05');
  assert.equal(december.read("hypertrophyEdition('2026-12-12').date"),'2026-12-12');
  assert.equal(snapshots[5][0][1].id,'remada_maq');
  assert.equal(snapshots[5][1][0].id,'smith_squat');
  assert.equal(snapshots[5][2][0].id,'chest_press');
  for(const i of [4,5,6,7,8])for(const [code,slot,sets,reps,rest] of [[0,1,4,[8,10],120],[1,0,4,[8,12],150],[2,0,3,[10,12],120]]){
    const ex=snapshots[i][code][slot];
    assert.deepEqual([ex.sets,ex.reps,ex.rest],[sets,reps,rest]);
  }
  now=Date.parse('2026-12-12T12:00:00Z');
  const upcoming=app();
  upcoming.read("S.start='2026-10-20';S.drafts={}");
  const upcomingState=upcoming.read('JSON.stringify(S)');
  for(const [code,slot,id] of [['A',1,'remada_maq'],['B',0,'smith_squat'],['C',0,'chest_press']])
    assert.equal(upcoming.read(`exList('${code}',trainingWeekIndex()+1)[${slot}].id`),id);
  assert.equal(upcoming.read('JSON.stringify(S)'),upcomingState);
  assert.equal(upcoming.read("hypertrophyEdition('2026-12-18').date"),'2026-12-12');
  assert.equal(upcoming.read("hypertrophyEdition('2026-12-19').date"),'2026-12-19');
  for(const code of ['A','B','C','D']){
    const ids=JSON.parse(upcoming.read(`JSON.stringify(allVar('${code}').map(e=>e.id))`));
    assert.equal(new Set(ids).size,ids.length);
  }
  for(const [i,ids] of [[6,['remada_cabo','leg_press_uni','sup_neutro']],[7,['remada_peito','leg_press','chest_press_incl']],[8,['remada_cabo','smith_squat','press_declinado_maq']]])
    assert.deepEqual([snapshots[i][0][1].id,snapshots[i][1][0].id,snapshots[i][2][0].id],ids);
  for(const [today,next,ids] of [
    ['2026-12-19','2026-12-26',['remada_cabo','leg_press_uni','sup_neutro']],
    ['2026-12-26','2027-01-02',['remada_peito','leg_press','chest_press_incl']],
    ['2027-01-02','2027-01-09',['remada_cabo','smith_squat','press_declinado_maq']]
  ]){
    now=Date.parse(today+'T12:00:00Z');
    const preview=app();preview.read("S.start='2026-10-20';S.drafts={}");
    const state=preview.read('JSON.stringify(S)');
    for(const [i,code,slot] of [[0,'A',1],[1,'B',0],[2,'C',0]])
      assert.equal(preview.read(`exList('${code}',trainingWeekIndex()+1)[${slot}].id`),ids[i]);
    assert.equal(preview.read('JSON.stringify(S)'),state);
    const eve=new Date(Date.parse(next)-864e5).toISOString().slice(0,10);
    assert.equal(preview.read(`hypertrophyEdition('${eve}').date`),today);
    assert.equal(preview.read(`hypertrophyEdition('${next}').date`),next);
  }
  now=originalNow;
  console.log('PASS: weekly variant schedules, cycle rollover and deload, read-only future previews, upgrade/draft preservation, separate variant loads, legacy exposure blocks, effort/recovery persistence, no load increases at failure/pain, evolution reporting, nutrition data/adherence/cooldown/bounds.');
  console.log('PASS: workout persistence, monthly imports, chronological next-workout rotation and classification, exercise image association/zoom, exact duration, separate calories, actual HR graph/scrubbing, dense-sample peak preservation and error handling. Health Connect responses are mocked.');
})().catch(error => { console.error(error); process.exitCode = 1; });
