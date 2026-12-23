// Stationary conversation frame, alternating speaker portrait, short/long replies and phone resize.
// Run after a build: npx vite preview --port 4173; node scripts/tests/browser-dialog-staly.mjs
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = process.env.BASE_URL ? null : await (await import('vite')).preview({ build: { outDir: process.env.BUILD_DIR || 'dist-test' }, preview: { host: '127.0.0.1', port: 4173, strictPort: true } });
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
await mkdir('work/dialog-staly', { recursive: true });
const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
try {
  for (const [name, viewport, touch] of [
    ['pc', { width: 1496, height: 738 }, false],
    ['telefon', { width: 844, height: 390 }, true],
    ['pion', { width: 390, height: 844 }, true],
  ]) {
    const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, locale: 'pl-PL' });
    await ctx.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
    // A resumed quest after defeating the imps, with bends still present in the old save.
    const kampania = { wersja: 1, rewizja: 4, zmiany: 0,
      poczatek: { numer: 'dialog', nabor: 'brak', sluzba: 'cywil', proby: [], lukMarcina: false, cien: false, luska: false },
      historia: ['1A/kopia', '1B/dalej', '1C/dalej', '1D/2A'],
      miejsca: { '2A': { lat: 51.25, lon: 22.45, warstwa: 0, wariant: 'podworze' } } };
    const piec = { trasy: {}, powroty: {}, osobno: true, fala: 'tragarz' };
    await ctx.route('**/*.supabase.co/**', r => {
      const n = new URL(r.request().url()).pathname.split('/').pop();
      let body = null;
      if (n === 'login') body = { token: 't', player: { name: 'Jam', idik: 'ANGELIKA', start_place: 'Lublin', start_x: 3000, start_y: 3000, map_scale: 1.92, save: { wersjaExp: 2, coins: 500, story: { st: 'cien', walked: 99, kampania, piec }, flagi: { samouczek: 1 } }, exp: '450', dead: false, age: 12, konto: true, immortal: true } };
      if (/game_content|school_quizzes|game_ports|kurier_wiesci|my_characters/.test(n)) body = [];
      if (n === 'game_settings' || n === 'game_stwory') body = {};
      if (n === 'server_now') body = new Date().toISOString();
      if (n === 'weather') body = { cell: 'test', at: new Date().toISOString(), h: [] };
      if (['heartbeat', 'save_game', 'save_game_v2', 'logout', 'log_error'].includes(n)) body = true;
      return r.fulfill({ json: body });
    });
    const ring = [0, 0, 5760, 0, 0, 5760, -5760, 0];
    await ctx.route('**/map/lublin.json', r => r.fulfill({ json: { unitsPerM: 1.92, w: 6000, h: 6000, bounds: { minLat: 51.2, maxLat: 51.3, minLon: 22.4, maxLon: 22.5 }, boundary: [ring], areas: [['paved', ring]], lines: [['minor', 0, [0, 3000, 5760, 0], 'Test']], buildings: [], pois: [], towns: [['Lublin', 2880, 2880]] } }));
    await ctx.route('**/map/world.json', r => r.fulfill({ json: { lublin: [], towns: [], edges: [] } }));
    const p = await ctx.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => {
      localStorage.setItem('exp-postac', JSON.stringify({ name: 'Jam', code: 'ANGELIKA' }));
      localStorage.setItem('exp-instalacja-proponowana', '1');
    });
    await p.goto(base + '?lang=pl&ostrosc=1&pogoda=czysto');
    const go = p.getByRole('button', { name: /Kontynuuj|▶ Jam/ });
    await go.waitFor({ timeout: 90000 });
    await p.evaluate(() => document.querySelectorAll('dialog#instalacja').forEach(d => d.remove()));
    await go.click();
    await p.waitForFunction(() => window.__game?.scene.isActive('game') && window.__game.scene.getScene('game').firstViewReady?.(), null, { timeout: 180000 });
    await p.waitForFunction(() => { const cover = document.querySelector('#loading-map'); return !cover || cover.hidden; }, null, { timeout: 180000 });
    const show = async (right, text, buttons = ['Dalej', 'Zamknij'], typing = false) => {
      await p.evaluate(({ right, text, buttons, typing }) => {
        const ui = window.__game.scene.getScene('ui');
        ui.showDialog({ title: right ? 'Piekarka' : 'Urzędnik', text, buttons, zamknij: buttons.length - 1,
          wypowiedz: { prawa: right, portret: 'gracz', kolejna: true }, natychmiast: !typing,
          onChoose: i => { window.__wybor = i; } });
      }, { right, text, buttons, typing });
      await p.waitForTimeout(100);
      return state();
    };
    const state = () => p.evaluate(() => {
      const ui = window.__game.scene.getScene('ui'), panel = ui.dialogBox.list[0];
      const portrait = ui.dialogBox.list.find(o => o.type === 'Image');
      return { frame: Array.from(panel.commandBuffer), portrait: portrait?.x,
        buttons: ui.dialogButtons.map(b => ({ index: b.index, x: b.rect.x, w: b.rect.width, y: b.rect.y, h: b.rect.height, visible: b.rect.visible })),
        scroll: ui.scrollMax, view: ui.view, typing: !!ui.pisanie };
    });
    const checkCentre = ({ buttons, view }) => {
      const centre = (buttons[0].x + buttons[1].x + buttons[1].w) / 2;
      assert(Math.abs(centre - view.width / 2) <= 0.5, name + ': centred on the viewport');
    };
    const result = await p.evaluate(() => {
      const game = window.__game.scene.getScene('game'), ui = window.__game.scene.getScene('ui');
      const q = game.sprawa, { player, city } = game;
      if (q?.stan?.etap !== '2A') throw Error('Expected the saved crate quest');
      const x = player.x, y = player.y;
      const at = (dx, dy) => city.toLatLon(x + dx, y + dy);
      const target = at(600, 0);
      Object.assign(q.stan.miejsca['2A'], target);
      q.dane.trasy['2A'] = [at(0, 0), at(0, 100), at(200, 100), target];
      const samples = [];
      for (const [dx, dy] of [[0, 0], [0, 100], [200, 100], [240, 150], [590, 0], [600, 0], [0, 0]]) {
        player.setPosition(x + dx, y + dy);
        game.emitHud();
        const pos = ui.hud.quests[0].pos, end = q.cel();
        samples.push(Math.hypot(pos.x - end.x, pos.y - end.y));
      }
      Object.assign(q.stan.miejsca['2A'], at(0, 0));
      game.emitHud();
      q.rozmawiaj();
      ui.dopiszDoKonca();
      return { samples, title: ui.dialogAktualny.title, buttons: ui.dialogAktualny.buttons, choices: q.dziennik().akcje.length };
    });
    assert(result.samples.every(d => d < 0.01), name + ': HUD never targets a bend');
    assert.equal(result.title, 'Skrzynia tragarza');
    assert.deepEqual(result.buttons, ['Zabierz zawór', 'Zamknij']);
    assert.equal(result.choices, 2, 'The journal offers both other leads');
    checkCentre(await state());
    await p.screenshot({ path: `work/dialog-staly/${name}-skrzynia.png`, timeout: 90000 });
    const pocket = name === 'telefon';
    const flow = await p.evaluate(async pocket => {
      const game = window.__game.scene.getScene('game'), ui = window.__game.scene.getScene('ui');
      const q = game.sprawa;
      const place = q.stan.miejsca['2A'];
      for (const id of ['2C', '2D', '3A']) q.stan.miejsca[id] = { ...place };
      const save = q.h.save;
      let saved;
      q.h.save = async () => { saved = structuredClone(q.dane); return true; };
      const choose = async label => {
        const d = ui.dialogAktualny, i = d.buttons.indexOf(label);
        if (i < 0) throw Error('Missing button ' + label + ' in ' + d.buttons);
        ui.closeDialog();
        d.onChoose(i);
        await Promise.resolve();
      };
      try {
        const crate = q.stan;
        q.stan = { ...crate, etap: '2C', trop: '2C' };
        q.dane.przyneta = true;
        const leaving = q.goal().pos;
        q.dane.przyneta = 'gotowa';
        const back = q.goal().pos;
        q.stan = crate;
        delete q.dane.przyneta;
        await choose('Zabierz zawór');
        const next = q.stan.etap;
        if (next !== '2D') throw Error('The valve should lead to the alchemist');
        q.rozmawiaj();
        for (let i = 0; i < 10 && ui.dialogAktualny.buttons.includes('Dalej'); i++) await choose('Dalej');
        await choose('Sprawdź składniki');
        const basket = ui.dialogAktualny.text;
        await choose('Zajrzyj do kosza');
        const question = ui.dialogAktualny.text;
        const buttons = ui.dialogAktualny.buttons;
        await choose('Zamknij');
        if (q.stan.etap !== '2D' || q.dane.sruby) throw Error('Closing the basket committed a choice');
        q.warzenie();
        await choose('Zajrzyj do kosza');
        const stale = ui.dialogAktualny.onChoose, revision = q.stan.rewizja;
        await choose(pocket ? 'Schowaj do kieszeni' : 'Oddaj śruby alchemiczce');
        stale(pocket ? 0 : 1);
        const brewed = { leaving, back, basket, question, buttons, end: q.stan.etap, saved: saved.sruby,
          revisions: q.stan.rewizja - revision, journal: q.dziennik().tekst };
        // Isolate the later repair without simulating the intervening journey.
        const afterBrewing = q.stan;
        // Test the live conversation and action callbacks without replaying the travel.
        const scene = (etap, variant) => {
          q.kursor = undefined;
          q.stan = { ...afterBrewing, etap, miejsca: { ...afterBrewing.miejsca, [etap]: { ...place, wariant: variant } } };
        };
        const checkText = txt => { if (!ui.dialogAktualny?.text.includes(txt)) throw Error('Expected ' + txt + ' in ' + ui.dialogAktualny?.text); };
        scene('1C');
        q.polki();
        await choose('Zdejmij blachę');
        await choose('Dotknij pustej półki');
        checkText('drży');
        await choose('Zamknij');
        scene('2B');
        q.worki();
        await choose('Obejrzyj pieczęcie');
        checkText('wosk');
        await choose('Zamknij');
        q.worki();
        await choose('Dotknij worków');
        checkText('ogona');
        await choose('Zamknij');
        scene('2C');
        q.rozmawiaj();
        await choose('Dalej');
        await choose('Dalej');
        checkText('A gorąca?');
        await choose('Podgrzej i zostaw pokrywkę');
        if (q.goal().pos !== null) throw Error('Arrow still visible during exchange');
        q.dane.przyneta = 'gotowa';
        q.rozmawiaj();
        checkText('Pokrywka zniknęła');
        if (!ui.dialogAktualny.buttons.includes('Zabierz zawór')) throw Error('No valve after trade');
        await choose('Zamknij');
        delete q.dane.przyneta;
        scene('3A');
        q.gwizdy(0);
        await choose('Dolna');
        await choose('Posłuchaj jeszcze raz');
        checkText('górna');
        await choose('Wróć do zamka');
        checkText('1/3');
        await choose('Środkowa');
        checkText('0/3');
        await choose('Zamknij');
        scene('5A', 'golab');
        q.interact();
        await choose('Obejrzyj kartkę pod światło');
        checkText('adres piekarni');
        await choose('Sprawdź pozostałe tropy');
        checkText('Julka dopisała');
        await choose('Zamknij');
        scene('5B', 'woz');
        q.interact();
        await choose('Podłóż deski pod koło');
        await choose('Porównaj formularze');
        checkText('nazwisko');
        await choose('Zamknij');
        scene('5D');
        q.interact();
        await choose('Powtórz rytm z piekarni');
        checkText('wymazać');
        await choose('Zamknij');
        scene('6E');
        q.wykonaj('6E','dalej');
        await choose('2 · 5 · 6');
        checkText('moje trzecie');
        await choose('3 · 6 · 7');
        if (q.stan.podetap !== 1) throw Error('Wrong reading after comparing clocks');
        q.kursor = undefined;
        q.stan = { ...afterBrewing, etap: '7B', miejsca: { ...afterBrewing.miejsca, '7B': place, '7C': place, '7D': place } };
        q.rozmawiaj();
        if (ui.dialogAktualny.title !== 'Tadeusz' || !ui.dialogAktualny.text.includes('Ręce mi drętwieją')) throw Error('Missing pump dialogue');
        await choose('Zamknij');
        if (q.stan.etap !== '7B') throw Error('Pump completed on close');
        q.rozmawiaj();
        await choose('Przejmij dźwignię');
        if (!ui.dialogAktualny.text.includes('rozciera dłonie')) throw Error('Missing rest at the pump');
        await choose('Oddaj mu dźwignię');
        if (q.stan.etap !== '7C') throw Error('Pump not completed');
        delete q.dane.sruby;
        q.rozmawiaj();
        if (!ui.dialogAktualny.text.includes('drugi kocioł')) throw Error('Missing boiler request');
        await choose('Dalej');
        const legacy = ui.dialogAktualny.buttons;
        await choose('Zamknij');
        q.dane.sruby = brewed.saved;
        const openClamps = async () => {
          q.rozmawiaj();
          await choose('Dalej');
          if (pocket) await choose('Pokaż śruby z kosza');
          if (ui.dialogAktualny.title !== 'Majster') throw Error('Wrong speaker at the wagon');
        };
        await openClamps();
        const words = ui.dialogAktualny.text;
        await choose('Zamknij');
        if (q.stan.etap !== '7C' || q.stan.naprawy.includes('7C')) throw Error('Repair committed on close');
        await openClamps();
        const again = ui.dialogAktualny.onChoose;
        await choose('Przytrzymaj obejmę');
        again(0);
        return { ...brewed, legacy, words, repaired: q.stan.etap, note: q.dziennik().tekst,
          repairs: q.stan.naprawy.filter(id => id === '7C').length };
      } finally { q.h.save = save; }
    }, pocket);
    assert.equal(flow.leaving, null);
    assert(flow.back && Number.isFinite(flow.back.x));
    assert.match(flow.basket, /Moje marchewki zwykle siedzą cicho, a nie brzęczą\./);
    assert.match(flow.question, /Skąd one mogły się wziąć\?/);
    assert.deepEqual(flow.buttons, ['Oddaj śruby alchemiczce', 'Schowaj do kieszeni', 'Zamknij']);
    assert.equal(flow.saved, pocket ? 'kieszen' : 'alchemiczka');
    assert.match(flow.journal, pocket ? /W kieszeni mam garść śrub/ : /Śruby z kosza zostały u alchemiczki/);
    assert.equal(flow.revisions, 1);
    assert.equal(flow.end, '3A');
    assert(flow.legacy.includes('Zdejmę rury z wozu') && flow.legacy.includes('Wyczyszczę przewód'));
    assert.match(flow.words, pocket ? /Niosłem je w koszu/ : /Alchemiczka odesłała mi śruby/);
    assert.equal(flow.repaired, '7D');
    assert.equal(flow.repairs, 1);
    assert.match(flow.note, /Śruby z kosza trzymają obie obejmy/);
    const left = await show(false, 'Jak dużego?');
    await p.waitForFunction(() => window.__game.scene.getScene('ui').dialogBox.list.some(o => o.type === 'Image'));
    const readyLeft = await state();
    const right = await show(true, 'Osiem kilo. Przytwierdzony na dwie śruby do ciężkiej podstawki.');
    checkCentre(left); checkCentre(right);
    assert.deepEqual(left.frame, right.frame, name + ': frame stays fixed across speaker/text changes');
    assert.deepEqual(left.buttons, right.buttons, name + ': buttons stay fixed');
    assert(right.portrait > readyLeft.portrait, name + ': portrait changes sides');
    await p.screenshot({ path: `work/dialog-staly/${name}.png`, timeout: 90000 });
    const long = await show(false, 'Dłuższa wypowiedź nadal musi mieścić się w tym samym oknie. '.repeat(30));
    assert.deepEqual(long.frame, left.frame, name + ': long replies preserve frame');
    assert(long.scroll > 0, name + ': long reply scrolls');
    await p.evaluate(() => { const ui = window.__game.scene.getScene('ui'); ui.setDialogScroll(ui.scrollMax); });
    const end = await state();
    assert(end.buttons.every(b => b.visible && b.y + b.h - end.scroll < end.view.height), name + ': long reply buttons reachable');
    const typed = await show(true, 'Osiem kilo. Przytwierdzony na dwie śruby do ciężkiej podstawki.', ['Dalej', 'Zamknij'], true);
    await p.waitForTimeout(700);
    assert.deepEqual(typed.frame, (await state()).frame, name + ': typing preserves frame');
    await p.evaluate(() => window.__game.scene.getScene('ui').dopiszDoKonca());
    // Open the real captain dialogue at the saved first exchange. Only the fight state is synthetic.
    const duel = await p.evaluate(choice => {
      const game = window.__game.scene.getScene('game'), ui = window.__game.scene.getScene('ui');
      ui.closeDialog();
      const p = { version: 1, scene: 9, cursor: 9, origin: 2, reply: 'trust', question: '', seen: [], marks: ['enter_solo'], outside: false, round: 0, hurt: 0, revision: 0 };
      const g = { s: { numer: 'dialog' }, dane: { szczelina: { progress: p } } };
      game.sprawa.orwin.talk(g, {}, p);
      ui.dopiszDoKonca();
      const d = ui.dialogAktualny;
      ui.closeDialog();
      d.onChoose(choice);
      ui.dopiszDoKonca();
      const result = g.dane.szczelina.progress;
      return { options: d.buttons, followUp: ui.dialogAktualny.buttons, next: ui.dialogAktualny.text, hurt: result.hurt, round: result.round };
    }, pocket ? 1 : 0);
    assert.deepEqual(duel.options.slice(0, 2), ['Złap za nadgarstek', 'Odepchnij go']);
    assert(duel.followUp.includes('Odciągnij tarczę'));
    assert(!duel.followUp.includes('Złap za nadgarstek'));
    assert.equal(duel.round, 1);
    assert.equal(duel.hurt, 0);
    assert.match(duel.next, pocket ? /^Odpychasz/ : /^Łapiesz/);
    const captain = await state();
    checkCentre(captain);
    assert.equal(captain.scroll, 0, name + ': all four buttons fit after the knife exchange');
    await p.screenshot({ path: `work/dialog-staly/${name}-kapitan.png`, timeout: 90000 });
    await show(true, 'Osiem kilo. Przytwierdzony na dwie śruby do ciężkiej podstawki.');
    if (touch) {
      await p.evaluate(() => document.fullscreenElement && document.exitFullscreen());
      await p.setViewportSize({ width: 844, height: 340 });
      await p.waitForTimeout(500);
      const resized = await show(false, 'Jak dużego?');
      checkCentre(resized);
      assert(resized.buttons.every(b => b.y >= 0 && b.y + b.h <= resized.view.height), name + ': buttons fit after resize');
    }
    await p.evaluate(() => { const ui = window.__game.scene.getScene('ui'); const b = ui.dialogButtons[0].rect; ui.onDialogTap(b.x + b.width / 2, b.y + b.height / 2); });
    // Let the dialog's anti-double-tap guard expire before the real input check.
    await p.waitForTimeout(300);
    await p.evaluate(() => { const ui = window.__game.scene.getScene('ui'); if (!ui.dialogBox) return; const b = ui.dialogButtons[0].rect; ui.onDialogTap(b.x + b.width / 2, b.y + b.height / 2); });
    assert.equal(await p.evaluate(() => window.__wybor), 0, name + ': button still selects');
    assert.deepEqual(errors, [], name + ': no browser errors');
    console.log('PASS', name, flow.saved, 'fixed target, exchange, crate, brewing, centred frame, portrait sides, typing, scrolling, resize, choice');
    await ctx.close();
  }
} finally { await browser.close(); await server?.httpServer.close(); }
