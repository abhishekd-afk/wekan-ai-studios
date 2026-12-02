import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './product/App';
import './product/product.css';
import './product/wekan.css';
import './product/site-theme.css';

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
