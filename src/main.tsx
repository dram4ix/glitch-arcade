import React from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter} from 'react-router-dom'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/cyrillic-600.css'
import '@fontsource/cormorant-garamond/latin-600-italic.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/cyrillic-400.css'
import App from './App'
import './style.css'
import './studio-polish.css'

import './game-edition.css'
import './game-feedback.css'

createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>)
