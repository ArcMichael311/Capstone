import { getBadges, getLevel, getRank, getStars } from '../Dashboard/playerProgress';
import { getDisplayName, mobileModules } from './mobileData';
import './Mobile.css';

export default function MobileProfile({ user, studentClassInfo, overallProgress = 0, progressByModule = {}, onNavigate }) {
  const name = getDisplayName(user);
  const email = user?.email || '';
  const rank = getRank(overallProgress);
  const level = getLevel(overallProgress);
  const stars = mobileModules.reduce((sum, module) => sum + getStars(progressByModule[module.key] || 0), 0);
  const badges = getBadges({ overall: overallProgress, ...progressByModule }).filter((badge) => badge.earned);
  const className = studentClassInfo?.className || studentClassInfo?.name;
  const teacher = [studentClassInfo?.teacherFirstName, studentClassInfo?.teacherLastName].filter(Boolean).join(' ');

  return (
    <section className="mb-screen mb-profile" aria-label="Profile">
      <div className="mb-profile-card">
        <span className="mb-avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
        <span className="mb-level-chip">Lv {level}</span>
        <h1>{name}</h1>
        {email && <p className="mb-email">{email}</p>}
        <span className="mb-rank-chip"><span aria-hidden="true">{rank.icon}</span> {rank.title}</span>
      </div>

      <div className="mb-stat-row">
        <div><strong>⭐ {stars}</strong><span>Stars</span></div>
        <div><strong>🏅 {badges.length}</strong><span>Badges</span></div>
        <div><strong>📈 {overallProgress}%</strong><span>Overall</span></div>
      </div>

      <h2 className="mb-section-title">🧑 My Account</h2>
      <div className="mb-info-list">
        <div className="mb-info">
          <span aria-hidden="true">🪪</span>
          <div><small>Name</small><strong>{name}</strong></div>
        </div>
        {email && (
          <div className="mb-info">
            <span aria-hidden="true">✉️</span>
            <div><small>Email</small><strong>{email}</strong></div>
          </div>
        )}
        <div className="mb-info">
          <span aria-hidden="true">🎒</span>
          <div><small>Account</small><strong>Student</strong></div>
        </div>
        {className && (
          <button type="button" className="mb-info mb-info-link" onClick={() => onNavigate('class', 'materials')}>
            <span aria-hidden="true">🏫</span>
            <div><small>My class</small><strong>{className}</strong>{teacher && <em>with {teacher}</em>}</div>
            <b aria-hidden="true">›</b>
          </button>
        )}
      </div>

      {badges.length > 0 && (
        <>
          <h2 className="mb-section-title">🏅 Latest Badges</h2>
          <div className="mb-badge-strip">
            {badges.map((badge, index) => (
              <span key={badge.key} className="mb-badge-chip" style={{ '--i': index }} title={badge.title}>
                <span aria-hidden="true">{badge.icon}</span> {badge.title}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
