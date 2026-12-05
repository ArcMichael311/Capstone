import homeIcon from '../Sidebar/Sidebar Icons/Mobile Icons/Home.png';
import moduleIcon from '../Sidebar/Sidebar Icons/Mobile Icons/Module.png';
import progressIcon from '../Sidebar/Sidebar Icons/Mobile Icons/Progress.png';
import profileIcon from '../Sidebar/Sidebar Icons/Mobile Icons/Profile.png';
import settingsIcon from '../Sidebar/Sidebar Icons/Mobile Icons/settings.png';
import './Mobile.css';

const tabs = [
  { key: 'home', label: 'Home', icon: homeIcon, view: 'dashboard', color: '#ec4899' },
  { key: 'modules', label: 'Modules', icon: moduleIcon, view: 'modules', color: '#3b82f6' },
  { key: 'progress', label: 'Progress', icon: progressIcon, view: 'progress', color: '#f59e0b' },
  { key: 'profile', label: 'Profile', icon: profileIcon, view: 'profile', section: 'info', color: '#10b981' },
  { key: 'settings', label: 'Settings', icon: settingsIcon, view: 'profile', section: 'settings', color: '#8b5cf6' },
];

export const getActiveTab = (activeView, activeSection) => {
  if (activeView === 'profile') return activeSection === 'settings' ? 'settings' : 'profile';
  if (activeView === 'modules') return 'modules';
  if (activeView === 'progress') return 'progress';
  return 'home';
};

export default function MobileNav({ activeView, activeSection, onNavigate }) {
  const activeKey = getActiveTab(activeView, activeSection);
  const activeIndex = Math.max(0, tabs.findIndex((tab) => tab.key === activeKey));

  const handleTap = (tab) => {
    navigator.vibrate?.(8);
    onNavigate(tab.view, tab.section || null);
  };

  return (
    <nav
      className="mb-nav"
      aria-label="Main navigation"
      style={{ '--active-index': activeIndex, '--active-color': tabs[activeIndex].color }}
    >
      <span className="mb-nav-glow" aria-hidden="true" />
      {tabs.map((tab) => {
        const isActive = tab.key === activeKey;
        return (
          <button
            key={tab.key}
            type="button"
            className={`mb-tab${isActive ? ' active' : ''}`}
            style={{ '--tab-color': tab.color }}
            onClick={() => handleTap(tab)}
            aria-current={isActive ? 'page' : undefined}
          >
            {/* The PNG is used as a mask so it can be tinted: grey normally, white on the coloured bubble when selected. */}
            <span className="mb-tab-bubble" aria-hidden="true">
              <span className="mb-tab-icon" style={{ '--icon': `url("${tab.icon}")` }} />
            </span>
            <span className="mb-tab-label">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
