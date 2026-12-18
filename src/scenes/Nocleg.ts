import { api } from '../api';
import { tx } from '../i18n';
import { session, saveNow } from '../quests';
import { resetTouch, resetKeys, consumeHeal, consumeStrong } from '../controls';
import { Biwak } from './Biwak';

/** The transparent screen intercepts world input. Only the sleeping phase dims it. */
export class Nocleg {
  private screen = document.createElement('div');
  private saved = false;
  private sending = false;
  private retry?: () => Promise<boolean>;
  readonly token = session.token;
  settled = false;

  constructor(readonly camp: Biwak, readonly x: number, readonly y: number, private done: () => void) {
    this.screen.className = 'm-screen';
    this.screen.id = 'biwak';
    this.screen.style.cssText = 'background:transparent;z-index:80;touch-action:none';
    document.body.append(this.screen);
    this.clearInput();
  }

  get current() { return this.screen.isConnected && this.token === session.token; }

  private clearInput() {
    resetTouch();
    resetKeys();
    consumeStrong();
    consumeHeal();
  }

  destroy() {
    this.screen.remove();
    this.clearInput();
    this.camp.destroy();
  }

  async finish(hp: number, earlierBeats: Promise<unknown>) {
    if (!this.current || this.settled) return;
    this.settled = true;
    this.screen.style.transition = 'background-color 650ms';
    this.screen.style.backgroundColor = 'rgba(9,12,25,.94)';
    await this.send(hp, Promise.all([earlierBeats, new Promise(resolve => setTimeout(resolve,700))]));
  }

  private async send(hp: number, ready: Promise<unknown>) {
    if (this.sending || !this.current) return;
    this.sending = true;
    const status = document.createElement('span');
    status.setAttribute('role','status');
    status.style.cssText = 'color:#ffdc95;align-self:flex-end;margin-bottom:12%;text-shadow:0 2px 3px #000';
    status.textContent = this.saved ? tx('Wylogowywanie…','Signing out…') : tx('Zapisywanie biwaku…','Saving camp…');
    this.screen.replaceChildren(status);
    try {
      if (!this.saved) {
        const response = this.retry ? this.retry() : saveNow(hp, {
          current: () => this.current,
          retain: retry => { this.retry = retry; },
        });
        this.saved = await response === true;
        await ready;
        if (!this.saved) throw new Error('save');
      }
      if (!this.current) return;
      status.textContent = tx('Wylogowywanie…','Signing out…');
      if (await api.confirmLogout(this.token, AbortSignal.timeout?.(15000)) !== true) throw new Error('logout');
    } catch {
      await ready;
      if (!this.current) return;
      this.sending = false;
      const panel = document.createElement('div');
      panel.className = 'm-box';
      const text = document.createElement('p');
      text.setAttribute('role','alert');
      text.textContent = this.saved
        ? tx('Gra zapisana. Nie udało się potwierdzić wylogowania.', 'Game saved. Could not confirm logout.')
        : tx('Brak potwierdzenia zapisu. Ponowienie nie zużyje kolejnej nocy.', 'Save not confirmed. Retrying will not use another night.');
      const button = document.createElement('button');
      button.className = 'm-btn m-primary';
      button.textContent = this.saved ? tx('Ponów wylogowanie','Retry logout') : tx('Ponów zapis','Retry save');
      button.onclick = () => { button.disabled = true; void this.send(hp, ready); };
      panel.append(text, button);
      this.screen.replaceChildren(panel);
      button.focus();
      return;
    }
    if (this.current) this.done();
  }
}
