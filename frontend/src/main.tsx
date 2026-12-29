import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient } from '@/app/queryClient';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import App from '@/App';
import { ThemeProvider } from '@/app/ThemeProvider';
import '@/styles/global.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root.');
const client = createQueryClient();
createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <QueryClientProvider client={client}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>,
);
