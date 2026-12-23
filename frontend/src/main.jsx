import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import './App.css';
import './styles/Global.css';
import './styles/DesignSystem.css';
import './styles/Business.css';
import './styles/Staff.css';
import './styles/Theme.css';
import './styles/Header.css';
import './styles/Motion.css';

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
