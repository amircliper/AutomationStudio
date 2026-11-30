// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Studio } from '../../src/features/studio/Studio.tsx';
import { UiProvider } from '../../src/shared/ui/primitives.tsx';
import { nextProject, type Project, type ProjectSave } from '../../src/core/studio/projects.ts';
const mock=vi.hoisted(()=>({request:vi.fn()}));
vi.mock('../../src/shared/messaging/client.ts',()=>({request:mock.request}));
afterEach(()=>{cleanup();mock.request.mockReset();});
describe('Workflow Studio UI',()=>{
 it('adds and edits a comment, validates, saves and reopens through project messaging',async()=>{
  let project:Project|undefined;
  mock.request.mockImplementation(async(command:string,payload:unknown)=>{if(command==='project.list')return project?[project]:[];if(command==='recording.list')return [];if(command==='project.save'){project=nextProject(payload as ProjectSave,project,100);return project;}throw Error('Unexpected request');});
  render(<UiProvider><Studio/></UiProvider>);
  await waitFor(()=>expect(mock.request).toHaveBeenCalledWith('project.list',null));
  fireEvent.change(screen.getByRole('textbox',{name:'Search actions'}),{target:{value:'Comment'}});
  fireEvent.click(screen.getByRole('button',{name:'Comment'}));
  fireEvent.change(screen.getByLabelText('Comment',{selector:'textarea'}),{target:{value:'Review first'}});
  fireEvent.click(screen.getByRole('button',{name:'Validate'}));
  expect(screen.getByText('Workflow structure is valid. Runtime results depend on the target page.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Save project'}));
  await waitFor(()=>expect(project?.bundle.workflows[0]?.steps[0]?.input).toEqual({text:'Review first'}));
  await waitFor(()=>expect(screen.getByText('Project saved locally.')).toBeTruthy());
  fireEvent.change(screen.getByLabelText('Open saved project'),{target:{value:project!.id}});
  expect(screen.getByText('Project opened.')).toBeTruthy();
 });
});
