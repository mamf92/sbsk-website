import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import '../../src/index.css';
import { MotionProvider } from '../../src/hooks/motion/MotionProvider';
import { Mockup } from './Mockup';

// No StrictMode here: in dev its double effect closes the shared Dialog right after it opens.
createRoot(document.getElementById('root')!).render(
  <MotionProvider>
    <MemoryRouter>
      <Mockup />
    </MemoryRouter>
  </MotionProvider>,
);
