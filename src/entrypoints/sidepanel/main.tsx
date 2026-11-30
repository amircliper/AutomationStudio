import { createRoot } from 'react-dom/client';
import { QuickAccess } from '../../features/workspace/QuickAccess.tsx';
import { UiProvider } from '../../shared/ui/primitives.tsx';
import { AppBoundary } from '../../features/workspace/AppBoundary.tsx';
import '../../shared/ui/theme.css';
const root=document.getElementById('root');
if(!root)throw new Error('Missing application root.');
createRoot(root).render(<AppBoundary><UiProvider><QuickAccess surface="sidepanel"/></UiProvider></AppBoundary>);
