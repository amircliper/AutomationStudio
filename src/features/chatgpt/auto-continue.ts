export const CONTINUE_TEXT = 'باریکلا ادامه بده';

export interface ChatState {
  conversation: string | null;
  responseKey: string | null;
  complete: boolean;
  editor: HTMLElement | null;
}

function visible(element: Element): boolean {
  if (element.getClientRects().length === 0) return false;
  const style = getComputedStyle(element);
  return style.display !== 'none' && style.visibility !== 'hidden';
}

export function readChatState(): ChatState {
  const conversation = /^\/(?:g\/[^/]+\/)?c\/[^/]+\/?$/.test(location.pathname)
    ? location.pathname.replace(/\/$/, '')
    : null;
  const responses = [...document.querySelectorAll<HTMLElement>('[data-chatgpt-assistant-response]')]
    .filter(visible);
  const response = responses.at(-1) ?? null;
  const responseKey = response?.getAttribute('data-content-search-unit-key')
    ?? response?.getAttribute('data-chatgpt-search-unit-key')
    ?? null;
  const users = [...document.querySelectorAll<HTMLElement>('[data-conversation-role="user"]')];
  const lastUser = users.at(-1);
  const assistantIsLast = Boolean(response && (!lastUser || Boolean(lastUser.compareDocumentPosition(response) & Node.DOCUMENT_POSITION_FOLLOWING)));
  const stopVisible = [...document.querySelectorAll<HTMLButtonElement>('button[aria-label="Stop"],button[data-testid="stop-button"]')].some(visible);
  const voiceVisible = [...document.querySelectorAll<HTMLButtonElement>('button[data-composer-voice-start="true"],button[aria-label="Start Voice"]')].some(visible);
  const editor = [...document.querySelectorAll<HTMLElement>('[contenteditable="true"][data-composer-markdown]')].find(visible) ?? null;
  return { conversation, responseKey, complete: assistantIsLast && !stopVisible && voiceVisible, editor };
}

export function canContinue(state: ChatState, sentKey: string | null): boolean {
  return Boolean(state.conversation && state.responseKey && state.complete && state.editor &&
    state.editor.textContent?.trim() === '' && state.responseKey !== sentKey);
}

export function sendContinue(editor: HTMLElement): boolean {
  if (!editor.isConnected || !visible(editor) || editor.textContent?.trim()) return false;
  editor.focus();
  const selection = document.getSelection();
  if (!selection || document.activeElement !== editor) return false;
  selection.selectAllChildren(editor);
  selection.collapseToEnd();
  if (!document.execCommand('insertText', false, CONTINUE_TEXT)) return false;
  const send = [...document.querySelectorAll<HTMLButtonElement>('button[data-testid="send-button"],button[aria-label="Send"],button[aria-label="Send prompt"],button[aria-label="Send message"]')]
    .find(button => visible(button) && !button.disabled);
  if (!send || !editor.textContent?.includes(CONTINUE_TEXT)) return false;
  send.click();
  return true;
}
