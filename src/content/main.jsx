import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './views/App.jsx'

console.log('[CRXJS] Hello world from content script!')
// src/content/main.jsx

const injectSpy = () => {
  const script = document.createElement('script');
  // Use chrome.runtime.getURL to get the safe, internal path to your spy file
  script.src = chrome.runtime.getURL('src/content/spy.js');
  
  script.onload = () => {
    console.log("Spy script loaded successfully!");
    script.remove(); // Clean up the DOM
  };

  (document.head || document.documentElement).appendChild(script);
};

// Listen for messages from the spy
window.addEventListener('message', (event) => {
  if (event.data.type === 'FROM_MONACO') {
    console.log("Code received in extension:", event.data.code);
  }
});

injectSpy();

// Trigger the spy every 2 seconds
setInterval(() => {
  window.dispatchEvent(new CustomEvent('request-code'));
}, 2000);
const container = document.createElement('div')
container.id = 'crxjs-app'
document.body.appendChild(container)
createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
