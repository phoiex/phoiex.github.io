import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import './style.css'
import './components/rooms.css'
import './components/compact.css'

const root = document.getElementById('root')!
const language = document.documentElement.lang === 'en' ? 'en' : 'zh'
const morning = document.documentElement.dataset.theme === 'light'
const page = <App language={language} morning={morning} />
if (root.firstChild && language === 'zh' && !morning) hydrateRoot(root, page)
else createRoot(root).render(page)
