import React from 'react';
import ReactDOM from 'react-dom/client';
import { loadLiveOverview } from './data/live.js';
import './index.css';

// The page derives its text from the figures as its modules load, so App is imported only once
// the API has answered (or the snapshot has been kept).
loadLiveOverview().then(async () => {
  const { default: App } = await import('./App.jsx');
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
