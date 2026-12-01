// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { canContinue, readChatState, sendContinue } from '../../src/features/chatgpt/auto-continue.ts';
import { parseWorkflowBundle } from '../../src/core/workflow/validation.ts';

beforeEach(() => {
  vi.stubGlobal('location', { pathname: '/c/test-conversation' });
  vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue({ length: 1 } as DOMRectList);
  document.body.innerHTML = `<h4 data-conversation-role="user"></h4>
    <div data-chatgpt-assistant-response data-content-search-unit-key="reply-1">Answer</div>
    <div contenteditable="true" data-composer-markdown></div>
    <button data-composer-voice-start="true">Voice</button>`;
});

describe('ChatGPT auto continue guard', () => {
  it('imports the saved workflow through the canonical schema', () => {
    const raw = JSON.parse(readFileSync(resolve(process.cwd(), 'examples/chatgpt-auto-continue.json'), 'utf8'));
    const bundle = parseWorkflowBundle(raw);
    expect(bundle.workflows[0]?.steps[0]?.kind).toBe('logic.while');
    expect(bundle.workflows[0]?.onError.mode).toBe('stop');
    const loop = bundle.workflows[0]?.steps[0];
    expect(loop?.kind).toBe('logic.while');
    if (loop?.kind !== 'logic.while') throw new Error('Expected loop');
    const send = loop.input.steps.find(step => step.id === 'send-continue-message');
    expect(send?.kind).toBe('browser.action');
    if (send?.kind !== 'browser.action') throw new Error('Expected browser action');
    expect(send.input).toEqual({
      operation: 'click',
      target: {
        origin: 'https://chatgpt.com',
        css: 'button[aria-label="Send"]',
        alternatives: [],
        frames: [],
        shadow: [],
      },
      mode: 'cdp',
    });
    expect(loop.input.steps.find(step => step.id === 'wait-for-empty-composer')?.options.timeoutMs).toBe(30000);
  });
  it('sends only once for a completed assistant response with an empty composer', () => {
    const state = readChatState();
    expect(state.complete).toBe(true);
    expect(canContinue(state, null)).toBe(true);
    expect(canContinue(state, 'reply-1')).toBe(false);
  });

  it('waits while a response is still generating', () => {
    document.body.insertAdjacentHTML('beforeend', '<button aria-label="Stop">Stop</button>');
    expect(canContinue(readChatState(), null)).toBe(false);
  });

  it('does not overwrite a manual draft or act before a new assistant reply', () => {
    document.querySelector<HTMLElement>('[data-composer-markdown]')!.textContent = 'Manual draft';
    expect(canContinue(readChatState(), null)).toBe(false);
    document.querySelector<HTMLElement>('[data-composer-markdown]')!.textContent = '';
    document.body.insertAdjacentHTML('beforeend', '<h4 data-conversation-role="user"></h4>');
    expect(canContinue(readChatState(), null)).toBe(false);
  });

  it('uses the Send label shown by the live ChatGPT composer', () => {
    const editor = document.querySelector<HTMLElement>('[data-composer-markdown]')!;
    document.body.insertAdjacentHTML('beforeend', '<button aria-label="Send">Send</button>');
    const clicked = vi.fn();
    document.querySelector('[aria-label="Send"]')!.addEventListener('click', clicked);
    document.execCommand = vi.fn(() => { editor.textContent = 'باریکلا ادامه بده'; return true; });
    expect(sendContinue(editor)).toBe(true);
    expect(clicked).toHaveBeenCalledOnce();
  });
});
