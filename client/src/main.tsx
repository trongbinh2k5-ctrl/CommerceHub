import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from './context';
import App from './App';
import './styles.css';
import './ui.css';
import './storefront.css';
import './completeness.css';
import './discovery.css';
import './typography-motion.css';
import './banner-motion.css';
import './header-cart.css';
import './brand.css';
import './chat.css';
import './account-actions.css';
import './ux-enhancements.css';
import './motion-effects.css';
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 30000, refetchOnWindowFocus: false } },
});
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <App />
      </SessionProvider>
    </QueryClientProvider>
  </BrowserRouter>,
);
