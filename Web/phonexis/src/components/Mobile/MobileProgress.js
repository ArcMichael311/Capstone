import { getBadges, getLevel, getNextRank, getRank, getStars } from '../Dashboard/playerProgress';
import { mobileModules } from './mobileData';
import './Mobile.css';

function Ring({ value, color, size = 64 }) {
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <span className="mb-ring" style={{ width: size, height: size, '--c': color }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="mb-ring-track" cx={size / 2} cy={size / 2} r={radius} strokeWidth={stroke} />
        <circle
          className="mb-ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          style={{ '--circ': circumference, '--offset': circumference * (1 - clamped / 100) }}
        />
      </svg>
      <b>{clamped}%</b>
    </span>
  );
}

export default function MobileProgress({ overallProgress = 0, progressByModule = {}, unlockedByModule = {} }) {
  const rank = getRank(overallProgress);
  const nextRank = getNextRank(overallProgress);
  const level = getLevel(overallProgress);
  const totalStars = mobileModules.reduce((sum, module) => sum + getStars(progressByModule[module.key] || 0), 0);
  const badges = getBadges({ overall: overallProgress, ...progressByModule });
  const earned = badges.filter((badge) => badge.earned).length;

  return (
    <section className="mb-screen mb-progress" aria-label="Progress">
      <header className="mb-header">
        <span className="mb-header-emoji" aria-hidden="true">🏆</span>
        <div>
          <h1>My Progress</h1>
          <p>Look how far you&apos;ve come!</p>
        </div>
      </header>

      <div className="mb-rank-hero">
        <Ring value={overallProgress} color="#ffffff" size={92} />
        <div className="mb-rank-copy">
          <small>Level {level}</small>
          <strong><span aria-hidden="true">{rank.icon}</span> {rank.title}</strong>
          <span>{nextRank ? `${nextRank.min - overallProgress}% more to become ${nextRank.icon} ${nextRank.title}` : 'You reached the top rank! 👑'}</span>
        </div>
      </div>

      <div className="mb-stat-row">
        <div><strong>⭐ {totalStars}<small>/12</small></strong><span>Stars</span></div>
        <div><strong>🏅 {earned}<small>/{badges.length}</small></strong><span>Badges</span></div>
        <div><strong>🌍 {mobileModules.filter((module) => (progressByModule[module.key] || 0) >= 100).length}<small>/4</small></strong><span>Worlds done</span></div>
      </div>

      <h2 className="mb-section-title">📚 Each Module</h2>
      <div className="mb-progress-list">
        {mobileModules.map((module, index) => {
          const progress = progressByModule[module.key] || 0;
          const stars = getStars(progress);
          const locked = !unlockedByModule[module.key];
          return (
            <article key={module.key} className={`mb-progress-item${locked ? ' locked' : ''}`} style={{ '--c': module.color, '--c-soft': module.soft, '--i': index }}>
              <Ring value={progress} color={module.color} />
              <div className="mb-progress-copy">
                <strong><span aria-hidden="true">{module.icon}</span> {module.title}</strong>
                <small>{module.world}</small>
                <span className="mb-world-stars" aria-label={`${stars} of 3 stars`}>
                  {[1, 2, 3].map((value) => <i key={value} className={value <= stars ? 'on' : ''}>★</i>)}
                </span>
              </div>
              <span className={`mb-status${progress >= 100 ? ' done' : ''}`}>
                {locked ? '🔒 Locked' : progress >= 100 ? '✓ Done' : progress > 0 ? 'Playing' : 'New'}
              </span>
            </article>
          );
        })}
      </div>

      <h2 className="mb-section-title">🏅 My Badges</h2>
      <p className="mb-section-sub">{earned === badges.length ? 'You collected every badge! Amazing!' : `${badges.length - earned} more to collect. Keep going!`}</p>
      <div className="mb-badges">
        {badges.map((badge, index) => (
          <div key={badge.key} className={`mb-badge${badge.earned ? ' earned' : ''}`} style={{ '--i': index }}>
            <span className="mb-badge-icon" aria-hidden="true">{badge.earned ? badge.icon : '🔒'}</span>
            <strong>{badge.title}</strong>
            <small>{badge.detail}</small>
          </div>
        ))}
      </div>
    </section>
  );
}
