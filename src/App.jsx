import { useState, useEffect } from 'react';
import CampaignBuilder from './components/CampaignBuilder.jsx';
import CampaignsDashboard from './components/CampaignsDashboard.jsx';
import OrdersDashboard from './components/OrdersDashboard.jsx';
import { subscribe, getConfirmedCampaigns } from './state/appState.js';
import './App.css';

// Get API key from environment variable (set in .env file)
const ENV_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY || '';

function App() {
  const [activeTab, setActiveTab] = useState('builder');
  const [apiKey, setApiKey] = useState(ENV_API_KEY);
  const [showSettings, setShowSettings] = useState(false);
  const [campaignCount, setCampaignCount] = useState(0);

  // Check if API key is configured via environment
  const hasEnvKey = Boolean(ENV_API_KEY);

  useEffect(() => {
    // If no env key, try loading from localStorage
    if (!ENV_API_KEY) {
      const savedKey = localStorage.getItem('openrouter_api_key');
      if (savedKey) setApiKey(savedKey);
    }

    // Subscribe to campaign updates
    const unsubscribe = subscribe(() => {
      setCampaignCount(getConfirmedCampaigns().length);
    });
    return unsubscribe;
  }, []);

  const handleSaveApiKey = () => {
    localStorage.setItem('openrouter_api_key', apiKey);
    setShowSettings(false);
  };

  const handleCampaignCreated = (campaign) => {
    // Switch to campaigns tab after creation to see it in the list
    console.log('Campaign created:', campaign);
    // Optional: setActiveTab('campaigns'); 
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">🌿</span>
            <h1>FarmSales</h1>
          </div>
          {/* Only show settings button if no env key */}
          {!hasEnvKey && (
            <button
              className="settings-btn"
              onClick={() => setShowSettings(!showSettings)}
              aria-label="Settings"
            >
              ⚙️
            </button>
          )}
        </div>

        {showSettings && !hasEnvKey && (
          <div className="settings-panel">
            <div className="settings-content">
              <label>OpenRouter API Key</label>
              <div className="api-key-input">
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-or-v1-..."
                />
                <button onClick={handleSaveApiKey}>Save</button>
              </div>
              <p className="settings-hint">
                Get your key at <a href="https://openrouter.ai/keys" target="_blank" rel="noopener">openrouter.ai/keys</a>
              </p>
            </div>
          </div>
        )}
      </header>

      <nav className="tab-nav">
        <button
          className={`tab-btn ${activeTab === 'builder' ? 'active' : ''}`}
          onClick={() => setActiveTab('builder')}
        >
          <span className="tab-icon">✨</span>
          <span className="tab-label">New</span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'campaigns' ? 'active' : ''}`}
          onClick={() => setActiveTab('campaigns')}
        >
          <span className="tab-icon">📊</span>
          <span className="tab-label">Campaigns</span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          <span className="tab-icon">📦</span>
          <span className="tab-label">Orders</span>
        </button>
      </nav>

      <main className="main-content">
        {activeTab === 'builder' && (
          <CampaignBuilder
            apiKey={apiKey}
            onCampaignCreated={handleCampaignCreated}
          />
        )}
        {activeTab === 'campaigns' && (
          <CampaignsDashboard />
        )}
        {activeTab === 'orders' && (
          <OrdersDashboard />
        )}
      </main>

      {/* Only show warning if no API key at all */}
      {!apiKey && (
        <div className="api-key-reminder">
          <span>⚠️</span>
          <span>Add your OpenRouter API key in settings to use the AI assistant</span>
        </div>
      )}
    </div>
  );
}

export default App;

