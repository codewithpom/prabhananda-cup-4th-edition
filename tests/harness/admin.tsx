// Renders the signed-in admin panel with fake context. Served by the dev server only; never built.
import { createRoot } from 'react-dom/client';
import { AppContext, AppProvider, useAppContext } from '../../src/AppContext';
import AdminPanel from '../../src/components/admin/AdminPanel';
import '../../src/index.css';

function SignedIn() {
  const ctx = useAppContext();
  const fail = async () => { throw new Error('PERMISSION_DENIED'); };
  const value = { ...ctx, adminUser: { email: 'harness@example.com' } as never, updateMatch: fail, upsertSponsor: fail, deleteSponsor: fail };
  return <AppContext.Provider value={value}><AdminPanel onClose={() => {}} /></AppContext.Provider>;
}
createRoot(document.getElementById('root')!).render(<AppProvider><SignedIn /></AppProvider>);
