import { useEffect, useState } from 'react';
import { useMicrophoneLevel } from '../../lib/useMicrophoneLevel';
import './Mobile.css';

const MUSIC_KEY = 'phonexis_music_volume';
const VOICE_KEY = 'phonexis_voice_settings';
const MUSIC_EVENT = 'phonexis:music-volume-change';

const readMusicVolume = () => {
  try {
    const stored = Number(localStorage.getItem(MUSIC_KEY));
    return localStorage.getItem(MUSIC_KEY) !== null && !Number.isNaN(stored) ? Math.round(Math.min(Math.max(stored, 0), 1) * 100) : 50;
  } catch (error) {
    return 50;
  }
};

const readVoiceSettings = () => {
  try {
    return JSON.parse(localStorage.getItem(VOICE_KEY) || '{}');
  } catch (error) {
    return {};
  }
};

const volumeEmoji = (value) => {
  if (value === 0) return '🔇';
  if (value < 40) return '🔈';
  if (value < 75) return '🔉';
  return '🔊';
};

export default function MobileSettings({ theme = 'light', onThemeChange, onLogout }) {
  const [music, setMusic] = useState(readMusicVolume);
  const [lastMusic, setLastMusic] = useState(() => readMusicVolume() || 50);
  const [sensitivity, setSensitivity] = useState(() => {
    const saved = readVoiceSettings().sensitivity;
    return Number.isFinite(saved) ? saved : 60;
  });
  const [testing, setTesting] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const mic = useMicrophoneLevel();

  // Stay in sync if the volume changes somewhere else (e.g. the desktop profile page).
  useEffect(() => {
    const sync = (event) => {
      const next = Number(event?.detail);
      if (!Number.isNaN(next)) setMusic(Math.round(Math.min(Math.max(next, 0), 1) * 100));
    };
    window.addEventListener(MUSIC_EVENT, sync);
    return () => window.removeEventListener(MUSIC_EVENT, sync);
  }, []);

  const applyMusic = (value) => {
    setMusic(value);
    if (value > 0) setLastMusic(value);
    try {
      localStorage.setItem(MUSIC_KEY, String(value / 100));
    } catch (error) {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent(MUSIC_EVENT, { detail: value / 100 }));
  };

  const applySensitivity = (value) => {
    setSensitivity(value);
    try {
      // Keep the other voice settings (mode, output volume) the desktop profile saves.
      localStorage.setItem(VOICE_KEY, JSON.stringify({ ...readVoiceSettings(), sensitivity: value }));
    } catch (error) {
      // ignore storage errors
    }
  };

  const toggleMicTest = async () => {
    if (testing) {
      mic.stop();
      setTesting(false);
      return;
    }
    const started = await mic.start({ sensitivity });
    setTesting(started);
  };

  const micBars = Array.from({ length: 12 }, (_, i) => mic.level >= ((i + 1) / 12) * 100);

  return (
    <section className="mb-screen mb-settings" aria-label="Settings">
      <header className="mb-header">
        <span className="mb-header-emoji" aria-hidden="true">⚙️</span>
        <div>
          <h1>Settings</h1>
          <p>Make Phonexis just right for you</p>
        </div>
      </header>

      {/* Music */}
      <div className="mb-setting-card" style={{ '--c': '#ec4899', '--c-soft': '#fce7f3', '--i': 0 }}>
        <div className="mb-setting-head">
          <span className="mb-setting-icon" aria-hidden="true">🎵</span>
          <div>
            <strong>Music Volume</strong>
            <small>Background music while you learn</small>
          </div>
          <b className="mb-setting-value">{music}%</b>
        </div>
        <div className="mb-slider-row">
          <button
            type="button"
            className="mb-round-btn"
            onClick={() => applyMusic(music === 0 ? lastMusic : 0)}
            aria-label={music === 0 ? 'Turn music on' : 'Mute music'}
          >
            {volumeEmoji(music)}
          </button>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={music}
            onChange={(event) => applyMusic(Number(event.target.value))}
            className="mb-slider"
            style={{ '--fill': `${music}%` }}
            aria-label="Music volume"
          />
        </div>
      </div>

      {/* Microphone */}
      <div className="mb-setting-card" style={{ '--c': '#3b82f6', '--c-soft': '#dbeafe', '--i': 1 }}>
        <div className="mb-setting-head">
          <span className="mb-setting-icon" aria-hidden="true">🎤</span>
          <div>
            <strong>Microphone</strong>
            <small>How well Phonexis hears your voice</small>
          </div>
          <b className="mb-setting-value">{sensitivity}%</b>
        </div>
        <div className="mb-slider-row">
          <span className="mb-round-btn mb-round-static" aria-hidden="true">👂</span>
          <input
            type="range"
            min="20"
            max="100"
            step="5"
            value={sensitivity}
            onChange={(event) => applySensitivity(Number(event.target.value))}
            className="mb-slider"
            style={{ '--fill': `${((sensitivity - 20) / 80) * 100}%` }}
            aria-label="Microphone sensitivity"
          />
        </div>
        <button type="button" className={`mb-mic-test${testing ? ' on' : ''}`} onClick={toggleMicTest}>
          {testing ? '⏹ Stop test' : '🎙️ Test my microphone'}
        </button>
        {testing && (
          <div className="mb-mic-meter" role="status" aria-label={`Microphone level ${mic.level}%`}>
            {micBars.map((lit, i) => <span key={i} className={lit ? 'lit' : ''} style={{ '--i': i }} />)}
            <small>{mic.level > 15 ? 'I can hear you! 🎉' : 'Say something...'}</small>
          </div>
        )}
        {mic.error && <p className="mb-error">{mic.error}</p>}
      </div>

      {/* Theme */}
      <div className="mb-setting-card" style={{ '--c': '#8b5cf6', '--c-soft': '#ede9fe', '--i': 2 }}>
        <div className="mb-setting-head">
          <span className="mb-setting-icon" aria-hidden="true">🎨</span>
          <div>
            <strong>Theme</strong>
            <small>Pick how Phonexis looks</small>
          </div>
        </div>
        <div className="mb-theme-row" role="radiogroup" aria-label="Theme">
          <button
            type="button"
            role="radio"
            aria-checked={theme === 'light'}
            className={`mb-theme light${theme === 'light' ? ' active' : ''}`}
            onClick={() => onThemeChange?.('light')}
          >
            <span aria-hidden="true">☀️</span>
            <strong>Light</strong>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={theme === 'dark'}
            className={`mb-theme dark${theme === 'dark' ? ' active' : ''}`}
            onClick={() => onThemeChange?.('dark')}
          >
            <span aria-hidden="true">🌙</span>
            <strong>Dark</strong>
          </button>
        </div>
      </div>

      {/* Logout (asks once so little fingers don't log out by accident) */}
      <div className="mb-logout-wrap">
        {confirmLogout ? (
          <div className="mb-logout-confirm">
            <strong>Leave Phonexis? 👋</strong>
            <div>
              <button type="button" className="mb-btn-soft" onClick={() => setConfirmLogout(false)}>Stay</button>
              <button type="button" className="mb-logout" onClick={onLogout}>Yes, log out</button>
            </div>
          </div>
        ) : (
          <button type="button" className="mb-logout" onClick={() => setConfirmLogout(true)}>
            🚪 Log out
          </button>
        )}
      </div>
    </section>
  );
}
