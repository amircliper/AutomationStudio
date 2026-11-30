import { Component, type ReactNode } from 'react';
import { Button, Notice } from '../../shared/ui/primitives.tsx';
export class AppBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 override state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 override render(){return this.state.failed?<main className="fatal-state"><Notice error>The workspace could not be displayed.</Notice><Button onClick={()=>location.reload()}>Reload workspace</Button></main>:this.props.children;}
}
