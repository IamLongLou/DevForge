/**
 * Entry point của scaffold React chạy bằng Vite/Google AI Studio.
 *
 * Nhiệm vụ: lấy DOM root, tạo React root, mount App và nạp stylesheet toàn cục.
 * File này không khởi chạy Electron, không spawn Java Backend và không thuộc
 * renderer production tại apps/desktop/renderer/.
 */
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
