export const SECTIONS = [
 {id:'overview',label:'Overview',description:'Workspace health and activity',phase:2},
 {id:'workflows',label:'Workflows',description:'Build and manage reusable automations',phase:7},
 {id:'tabs',label:'Browser Tabs',description:'Assign workflows to browser tabs',phase:8},
 {id:'executions',label:'Executions',description:'Monitor independent runs and waits',phase:8},
 {id:'schedules',label:'Schedules',description:'Plan one-time and recurring workflow launches',phase:11},
 {id:'history',label:'History',description:'Inspect previous executions',phase:12},
 {id:'assets',label:'Asset Library',description:'Manage images and project resources',phase:10},
 {id:'settings',label:'Settings',description:'Customize appearance and engine preferences',phase:2},
] as const;
export type SectionId = typeof SECTIONS[number]['id'];
export function searchSections(query:string){const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);return SECTIONS.filter(s=>terms.every(t=>`${s.label} ${s.description}`.toLowerCase().includes(t)));}
