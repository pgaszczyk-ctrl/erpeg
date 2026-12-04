type AdminCall = <T>(fn: string, args: Record<string, unknown>) => Promise<T>;

interface EditorRequest {
  id: number;
  action: 'list' | 'open' | 'save';
  draftId?: string;
  quest?: unknown;
}

export function umlQuizy(main: HTMLElement, call: AdminCall, missions: unknown[], items: Array<[string, string]>) {
  main.style.maxWidth = 'none';
  const frame = document.createElement('iframe');
  frame.title = 'Quizy UML beta';
  frame.src = new URL('./admin-uml/index.html', window.location.href).href;
  frame.setAttribute('sandbox', 'allow-scripts allow-downloads allow-modals');
  frame.referrerPolicy = 'no-referrer';
  frame.style.cssText = 'display:block;width:100%;height:calc(100dvh - 135px);min-height:480px;border:1px solid var(--line);border-radius:8px';
  let active: MessagePort | undefined;
  frame.addEventListener('load', () => {
    active?.close();
    if (!frame.isConnected || !frame.contentWindow) return;
    const channel = new MessageChannel();
    active = channel.port1;
    active.onmessage = async ({ data }: MessageEvent<EditorRequest>) => {
      if (!frame.isConnected || !data || !Number.isSafeInteger(data.id)) return;
      const reply = (result: unknown, error?: string) => {
        if (frame.isConnected) channel.port1.postMessage({ id: data.id, result, error });
      };
      try {
        if (data.action === 'list') {
          reply(await call('admin_uml_quest_list', {}));
        } else if (data.action === 'open' && typeof data.draftId === 'string') {
          reply(await call('admin_uml_quest_open', { p_id: data.draftId }));
        } else if (data.action === 'save' && typeof data.draftId === 'string') {
          reply(await call('admin_uml_quest_save', { p_id: data.draftId, p_quest: data.quest }));
        } else {
          reply(null, 'Nieznana operacja edytora.');
        }
      } catch (error) {
        reply(null, error instanceof Error ? error.message : 'Błąd serwera.');
      }
    };
    // Opaque sandbox origin requires "*". Only this child receives the port.
    frame.contentWindow.postMessage({ type: 'erpeg-admin-uml', missions, items }, '*', [channel.port2]);
  });
  main.append(frame);
}
