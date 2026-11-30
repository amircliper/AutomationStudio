import { createRoot } from 'react-dom/client';
import { Dashboard } from '../../features/workspace/Dashboard.tsx';
import { UiProvider } from '../../shared/ui/primitives.tsx';
import { AppBoundary } from '../../features/workspace/AppBoundary.tsx';
import '../../shared/ui/theme.css';
const root=document.getElementById('root');
if(!root)throw new Error('Missing application root.');
createRoot(root).render(<AppBoundary><UiProvider><Dashboard/></UiProvider></AppBoundary>);
