import { Workflow } from 'lucide-react';
export function Brand({compact=false}:{compact?:boolean}){return <div className="brand"><div className="brand-mark"><Workflow size={22} strokeWidth={2.2} aria-hidden="true"/></div>{!compact&&<div><strong>Automation Studio</strong><span>Personal workspace</span></div>}</div>}
