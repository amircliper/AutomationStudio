// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { domAction } from '../../src/core/browser/dom.ts';

const target = () => ({ origin: location.origin, css: 'button[data-composer-voice-start="true"]', alternatives: [], frames: [], shadow: [] });

beforeEach(() => {
  document.body.innerHTML = '';
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 30, height: 20 } as DOMRect);
});

describe('visible DOM target resolution', () => {
  it('ignores a hidden duplicate before deciding that a wait target is ambiguous', () => {
    document.body.innerHTML = '<button data-composer-voice-start="true" style="display:none">Hidden</button><button data-composer-voice-start="true">Visible</button>';
    expect(domAction(target(), 'waitElement')).toEqual({ status: 'ok' });
  });

  it('uses an alternative when the primary selector only finds hidden elements', () => {
    document.body.innerHTML = '<button data-composer-voice-start="true" hidden>Hidden</button><aside role="alert">Limit</aside>';
    expect(domAction({ ...target(), alternatives: ['aside[role="alert"]'] }, 'waitElement')).toEqual({ status: 'ok' });
  });

  it('still rejects two visible targets without choosing one', () => {
    document.body.innerHTML = '<button data-composer-voice-start="true">One</button><button data-composer-voice-start="true">Two</button>';
    expect(domAction(target(), 'waitElement')).toEqual({ status: 'ambiguous' });
  });

  it('only treats the latest assistant turn as a reply', () => {
    const reply = { ...target(), css: 'body:has([data-virtualized-turn]:last-child [data-chatgpt-assistant-response])' };
    document.body.innerHTML = '<div data-virtualized-turn><div data-chatgpt-assistant-response>Earlier answer</div></div><div data-virtualized-turn>Hmm...something seems to have gone wrong.</div>';
    expect(domAction(reply, 'waitElement')).toEqual({ status: 'missing' });
    document.body.lastElementChild!.innerHTML = '<div data-chatgpt-assistant-response>New answer</div>';
    expect(domAction(reply, 'waitElement')).toEqual({ status: 'ok' });
  });
});
