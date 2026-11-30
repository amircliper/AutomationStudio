// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DEFAULT_SETTINGS } from '../../src/core/settings/settings.ts';
import { SettingsPage } from '../../src/features/workspace/SettingsPage.tsx';
import type { Workspace } from '../../src/features/workspace/useWorkspace.ts';
function fixture():Workspace{return {settings:{...DEFAULT_SETTINGS},logs:[],status:'ready',saving:false,error:'',notice:'',load:vi.fn(async()=>{}),save:vi.fn(async()=>true),clearNotice:vi.fn(),clearError:vi.fn()};}
afterEach(cleanup);
describe('Settings UI',()=>{
 it('shows persisted values, marks modifications and saves only explicitly',async()=>{const w=fixture();render(<SettingsPage workspace={w}/>);const save=screen.getByRole('button',{name:'Save changes'}) as HTMLButtonElement;expect(save.disabled).toBe(true);fireEvent.click(screen.getByRole('radio',{name:'Dark'}));expect(save.disabled).toBe(false);expect(w.save).not.toHaveBeenCalled();fireEvent.click(save);await waitFor(()=>expect(w.save).toHaveBeenCalledWith({...DEFAULT_SETTINGS,theme:'dark'}));});
 it('discards unsaved edits',()=>{const w=fixture();render(<SettingsPage workspace={w}/>);fireEvent.click(screen.getByRole('radio',{name:'Light'}));fireEvent.click(screen.getByRole('button',{name:'Discard'}));expect((screen.getByRole('radio',{name:'System'}) as HTMLInputElement).checked).toBe(true);expect(w.save).not.toHaveBeenCalled();});
 it('blocks overwriting changed settings from another view',()=>{const w=fixture();const {rerender}=render(<SettingsPage workspace={w}/>);fireEvent.click(screen.getByRole('radio',{name:'Dark'}));rerender(<SettingsPage workspace={{...w,settings:{...w.settings,maxConcurrentRuns:9}}}/>);expect(screen.getByRole('alert').textContent).toContain('Settings changed in another view');expect((screen.getByRole('button',{name:'Save changes'}) as HTMLButtonElement).disabled).toBe(true);fireEvent.click(screen.getByRole('button',{name:'Reload settings'}));expect((screen.getByRole('radio',{name:'System'}) as HTMLInputElement).checked).toBe(true);});
 it('disables settings when the background is disconnected',()=>{render(<SettingsPage workspace={{...fixture(),status:'error'}}/>);expect((screen.getByRole('radio',{name:'Dark'}) as HTMLInputElement).matches(':disabled')).toBe(true);expect((screen.getByRole('button',{name:'Save changes'}) as HTMLButtonElement).disabled).toBe(true);});
});
