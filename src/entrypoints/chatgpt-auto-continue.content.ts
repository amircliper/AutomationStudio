import { defineContentScript } from 'wxt/utils/define-content-script';
import { canContinue, readChatState, sendContinue } from '../features/chatgpt/auto-continue.ts';

export default defineContentScript({
  matches: ['https://chatgpt.com/*'],
  runAt: 'document_idle',
  main() {
    const storagePrefix = 'automation-studio:chatgpt-auto-continue:';
    const host = document.createElement('div');
    host.id = 'automation-studio-chatgpt-auto-continue';
    host.style.cssText = 'position:fixed;right:16px;bottom:80px;z-index:2147483647';
    const shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `<style>
      :host{all:initial} .panel{font:13px system-ui,sans-serif;color:#fff;background:#202632;border:1px solid #576176;border-radius:12px;padding:8px 10px;box-shadow:0 4px 18px #0005;display:flex;align-items:center;gap:8px;max-width:260px}
      button{font:inherit;border:0;border-radius:8px;padding:6px 9px;background:#d4d9e3;color:#161b26;cursor:pointer;white-space:nowrap}button.on{background:#96e6b1}
      .status{font-size:11px;line-height:1.3;max-width:140px}
    </style><div class="panel"><button type="button" aria-label="Toggle ChatGPT auto continue">Auto continue: Off</button><span class="status" role="status">Ready</span></div>`;
    const toggle = shadow.querySelector('button');
    const status = shadow.querySelector<HTMLElement>('.status');
    if (!toggle || !status) return;
    document.documentElement.append(host);
    let path: string | null = null;
    let enabled = false;
    let sentKey: string | null = null;
    let candidateKey: string | null = null;
    let candidateSince = 0;
    let pending = false;
    let sending = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastStatus = '';

    function setStatus(value: string) {
      if (value !== lastStatus) { status!.textContent = value; lastStatus = value; }
    }
    function syncPath(next: string | null) {
      if (path === next) return;
      path = next;
      enabled = next !== null && sessionStorage.getItem(storagePrefix + next) === 'on';
      sentKey = next ? sessionStorage.getItem(storagePrefix + next + ':sent') : null;
      candidateKey = null;
      candidateSince = 0;
      host.hidden = next === null;
      toggle!.textContent = enabled ? 'Auto continue: On' : 'Auto continue: Off';
      toggle!.classList.toggle('on', enabled);
      setStatus(enabled ? 'Waiting for a completed reply' : 'Ready');
    }
    function schedule() {
      if (pending) return;
      pending = true;
      timer = setTimeout(() => { pending = false; check(); }, 350);
    }
    function check() {
      const state = readChatState();
      syncPath(state.conversation);
      if (!enabled || sending) return;
      if (!canContinue(state, sentKey)) {
        candidateKey = null;
        setStatus(state.complete && state.editor?.textContent?.trim() ? 'Waiting for an empty composer' : 'Waiting for a completed reply');
        return;
      }
      if (candidateKey !== state.responseKey) {
        candidateKey = state.responseKey;
        candidateSince = Date.now();
        setStatus('Checking reply completion');
        return;
      }
      if (Date.now() - candidateSince < 1500) return;
      sending = true;
      const key = state.responseKey!;
      // Record the response before the browser effect. An uncertain send is never retried.
      sentKey = key;
      sessionStorage.setItem(storagePrefix + path + ':sent', key);
      const sent = sendContinue(state.editor!);
      if (!sent) {
        enabled = false;
        sessionStorage.removeItem(storagePrefix + path);
        toggle!.textContent = 'Auto continue: Off';
        toggle!.classList.remove('on');
        setStatus('Send failed; check the composer');
      } else setStatus('Sent; waiting for next reply');
      sending = false;
    }
    toggle.addEventListener('click', () => {
      if (!path) return;
      enabled = !enabled;
      if (enabled) sessionStorage.setItem(storagePrefix + path, 'on');
      else sessionStorage.removeItem(storagePrefix + path);
      toggle.textContent = enabled ? 'Auto continue: On' : 'Auto continue: Off';
      toggle.classList.toggle('on', enabled);
      candidateKey = null;
      setStatus(enabled ? 'Waiting for a completed reply' : 'Paused');
      schedule();
    });
    const observer = new MutationObserver(schedule);
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-label', 'data-content-search-unit-key'] });
    const interval = setInterval(schedule, 1000);
    window.addEventListener('pagehide', () => { observer.disconnect(); clearInterval(interval); if (timer) clearTimeout(timer); });
    check();
  },
});
