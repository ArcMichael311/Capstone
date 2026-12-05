import { useState } from 'react';
import { getStars } from '../Dashboard/playerProgress';
import { mobileModules } from './mobileData';
import './Mobile.css';

export default function MobileModules({ onNavigate, onSelectModule, progressByModule = {}, unlockedByModule = {}, studentClassInfo = null, studentMaterials = [] }) {
  const currentKey = mobileModules.find((module) => unlockedByModule[module.key] && (progressByModule[module.key] || 0) < 100)?.key;
  const teacherName = [studentClassInfo?.teacherFirstName, studentClassInfo?.teacherLastName].filter(Boolean).join(' ');
  const [openKey, setOpenKey] = useState(currentKey || 'alphabet');

  return (
    <section className="mb-screen mb-modules" aria-label="Modules">
      <header className="mb-header">
        <span className="mb-header-emoji" aria-hidden="true">🗺️</span>
        <div>
          <h1>Pick a World</h1>
          <p>Tap a world to see its lessons and games</p>
        </div>
      </header>

      {studentClassInfo?.classId ? (
        <article className="mb-class-card">
          <div className="mb-class-head">
            <span className="mb-class-icon" aria-hidden="true">🏫</span>
            <div>
              <small>My Teacher&apos;s Class</small>
              <strong>{studentClassInfo.className || studentClassInfo.name || 'My Class'}</strong>
              {teacherName && <span>👩‍🏫 {teacherName}</span>}
            </div>
          </div>
          <div className="mb-class-actions">
            <button type="button" onClick={() => onNavigate('class', 'materials')}>
              <span aria-hidden="true">📚</span>
              <strong>Materials</strong>
              <small>{studentMaterials.length} file{studentMaterials.length === 1 ? '' : 's'}</small>
            </button>
            <button type="button" onClick={() => onNavigate('class', 'pretests')}>
              <span aria-hidden="true">📝</span>
              <strong>Pretests</strong>
              <small>Take a quest</small>
            </button>
          </div>
        </article>
      ) : (
        <article className="mb-class-card mb-class-empty">
          <span className="mb-class-icon" aria-hidden="true">🏫</span>
          <div>
            <strong>No class yet</strong>
            <small>Ask your teacher for a class code, then join from Home.</small>
          </div>
        </article>
      )}

      <h2 className="mb-section-title">🗺️ Learning Worlds</h2>
      <div className="mb-world-list">
        {mobileModules.map((module, index) => {
          const progress = progressByModule[module.key] || 0;
          const locked = !unlockedByModule[module.key];
          const isOpen = openKey === module.key && !locked;
          const stars = getStars(progress);
          const previous = mobileModules[index - 1];

          return (
            <article
              key={module.key}
              className={`mb-world${isOpen ? ' open' : ''}${locked ? ' locked' : ''}${module.key === currentKey ? ' current' : ''}`}
              style={{ '--c': module.color, '--c-dark': module.dark, '--c-soft': module.soft, '--i': index }}
            >
              <button
                type="button"
                className="mb-world-head"
                onClick={() => !locked && setOpenKey(isOpen ? null : module.key)}
                aria-expanded={isOpen}
                disabled={locked}
              >
                <span className="mb-world-icon" aria-hidden="true">{locked ? '🔒' : module.icon}</span>
                <span className="mb-world-copy">
                  <small>World {index + 1} · {module.world}</small>
                  <strong>{module.title}</strong>
                  {locked ? (
                    <span className="mb-world-lock">Finish {previous?.world || 'the world before'} to unlock</span>
                  ) : (
                    <span className="mb-world-bar" aria-label={`${progress}% complete`}>
                      <span style={{ width: `${progress}%` }} />
                    </span>
                  )}
                </span>
                <span className="mb-world-side">
                  {module.key === currentKey && <span className="mb-here">You are here!</span>}
                  {!locked && (
                    <span className="mb-world-stars" aria-label={`${stars} of 3 stars`}>
                      {[1, 2, 3].map((value) => <i key={value} className={value <= stars ? 'on' : ''}>★</i>)}
                    </span>
                  )}
                  {!locked && <b className="mb-world-pct">{progress >= 100 ? '✓' : `${progress}%`}</b>}
                </span>
              </button>

              {isOpen && (
                <div className="mb-world-body">
                  <p>{module.description}</p>
                  <button type="button" className="mb-play" onClick={() => onSelectModule(module.key)}>
                    ▶ {progress > 0 ? 'Continue' : 'Start'} {module.world}
                  </button>
                  <div className="mb-quests">
                    {module.sections.map((section, sectionIndex) => (
                      <button
                        key={section.key}
                        type="button"
                        className={`mb-quest${section.isGame ? ' game' : ''}`}
                        style={{ '--i': sectionIndex }}
                        onClick={() => onNavigate(module.key, section.key)}
                      >
                        <span aria-hidden="true">{section.icon}</span>
                        <strong>{section.label}</strong>
                        {section.isGame && <small>GAME</small>}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
