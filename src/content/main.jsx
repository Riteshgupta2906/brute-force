
// src/content/main.jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import FloatingButton from '../components/FloatingButton'
import ChatPanel from '../components/chat/ChatPanel'
import styles from '../index.css?inline'
import './messageListener' // Import to activate listeners

console.log('[LeetCode AI] Initializing extension content script...')

// Create host element for Shadow DOM
const hostElement = document.createElement('div')
hostElement.id = 'leetcode-ai-extension-host'
hostElement.style.cssText = 'all: initial; position: fixed; z-index: 2147483647;'
document.body.appendChild(hostElement)

// Create Shadow DOM
const shadowRoot = hostElement.attachShadow({ mode: 'open' })

// Inject styles
const styleElement = document.createElement('style')
styleElement.textContent = styles
shadowRoot.appendChild(styleElement)

// Create React mount point
const reactMountPoint = document.createElement('div')
reactMountPoint.id = 'react-root'
shadowRoot.appendChild(reactMountPoint)

// Render React app
const root = ReactDOM.createRoot(reactMountPoint)
root.render(
  <React.StrictMode>
    <FloatingButton />
    <ChatPanel />
  </React.StrictMode>
)

console.log('[LeetCode AI] Extension loaded with Shadow DOM ✅')
