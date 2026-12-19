import { resetKeys, resetTouch } from '../controls';
import { tx } from '../i18n';
import { NOC, ciemnoscNocy, ustawCiemnoscNocy } from '../ustawieniaGracza';

export function openNightSettings(preview: () => void): Promise<void> {
  return new Promise(resolve => {
    const previous = document.activeElement as HTMLElement | null;
    resetKeys();
    resetTouch();
    const root = document.createElement('div');
    root.className = 'm-screen';
    root.id = 'night-settings';
    // Leave the actual world visible, including the hero and nearby lamps.
    root.style.background = 'transparent';
    const box = document.createElement('div');
    box.className = 'm-box';
    box.style.cssText = 'max-width:380px;margin:auto auto 0;padding:14px;gap:6px;box-shadow:0 4px 18px #0009';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'night-label');
    const label = document.createElement('label');
    label.id = 'night-label';
    label.htmlFor = 'night-range';
    label.textContent = tx('Ciemność nocy', 'Night darkness');
    label.style.cssText = 'color:#f7c531;font-size:19px;font-weight:bold';
    const value = document.createElement('span');
    value.style.float = 'right';
    value.setAttribute('aria-hidden', 'true');
    label.append(value);
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.id = label.htmlFor;
    slider.min = String(NOC.min);
    slider.max = String(NOC.max);
    slider.step = '1';
    slider.style.cssText = 'width:100%;margin:0;height:40px;accent-color:#f7c531;touch-action:none;cursor:pointer';
    const ends = document.createElement('div');
    ends.style.cssText = 'display:flex;justify-content:space-between;color:#efdfbf;font-size:13px';
    for (const caption of [NOC.min + '% · ' + tx('jaśniej', 'lighter'), tx('ciemniej', 'darker') + ' · ' + NOC.max + '%']) {
      const end = document.createElement('span');
      end.textContent = caption;
      ends.append(end);
    }
    const row = document.createElement('div');
    row.className = 'ph-row';
    const defaults = document.createElement('button'), back = document.createElement('button');
    defaults.className = back.className = 'm-btn';
    defaults.textContent = tx('Domyślne', 'Default') + ' ' + NOC.domyslna + '%';
    back.textContent = tx('Gotowe', 'Done');
    back.style.cssText = 'background:#f7c531;color:#261909;font-weight:bold';
    const refresh = () => {
      slider.value = String(ciemnoscNocy());
      value.textContent = slider.value + '%';
      slider.setAttribute('aria-valuetext', value.textContent);
    };
    let frame = 0;
    function change(v: number) {
      ustawCiemnoscNocy(v);
      refresh();
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; preview(); });
    }
    slider.oninput = () => change(slider.valueAsNumber);
    defaults.onclick = () => change(NOC.domyslna);
    function done() {
      document.removeEventListener('keydown', key, true);
      if (frame) { cancelAnimationFrame(frame); preview(); }
      root.remove();
      resetKeys();
      resetTouch();
      previous?.focus();
      resolve();
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); done(); }
      if (e.key !== 'Tab') return;
      if (e.shiftKey && document.activeElement === slider) { e.preventDefault(); back.focus(); }
      else if (!e.shiftKey && document.activeElement === back) { e.preventDefault(); slider.focus(); }
    }
    back.onclick = done;
    document.addEventListener('keydown', key, true);
    refresh();
    row.append(defaults, back);
    box.append(label, ends, slider, row);
    root.append(box);
    document.body.append(root);
    slider.focus({ preventScroll: true });
  });
}
