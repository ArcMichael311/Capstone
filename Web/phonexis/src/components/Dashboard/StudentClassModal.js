import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchPretestForStudent, fetchStudentPretests, submitPretestAttempt } from '../../lib/supabaseClient';
import { playSound } from '../Modules/shared/gameSounds';
import MaterialViewer from './MaterialViewer';
import './StudentClass.css';

const materialTypes = {
  pdf: { key: 'pdf', icon: '📄', label: 'PDF' },
  ppt: { key: 'ppt', icon: '📊', label: 'Slides' },
  pptx: { key: 'ppt', icon: '📊', label: 'Slides' },
  mp4: { key: 'mp4', icon: '🎬', label: 'Video' },
  mp3: { key: 'mp3', icon: '🎵', label: 'Audio' },
  doc: { key: 'doc', icon: '📝', label: 'Word' },
  docx: { key: 'doc', icon: '📝', label: 'Word' },
};

// What the big button on each material card says.
const openLabels = {
  mp4: '▶ Watch',
  mp3: '🎧 Listen',
  pdf: '📖 Read',
  doc: '📖 Read',
  ppt: '📊 View Slides',
};

const extensionOf = (fileName = '') => {
  const dotIndex = fileName.lastIndexOf('.');
  return dotIndex >= 0 ? fileName.slice(dotIndex + 1).toLowerCase() : '';
};

const getMaterialInfo = (material) => (
  materialTypes[String(material.materialType || '').toLowerCase()]
  || materialTypes[extensionOf(material.fileName)]
  || { key: 'file', icon: '📁', label: 'File' }
);

// Save downloads under the material's title ("Vowel Sounds.pdf"), not the stored file name.
const getDownloadName = (material) => {
  const extension = extensionOf(material.fileName);
  const base = String(material.title || material.fileName || 'material').replace(/[\\/:*?"<>|]/g, '').trim() || 'material';
  return extension && !base.toLowerCase().endsWith(`.${extension}`) ? `${base}.${extension}` : base;
};

const getStars = (score, total) => {
  const ratio = total > 0 ? score / total : 0;
  if (ratio >= 1) return 3;
  if (ratio >= 0.7) return 2;
  if (ratio >= 0.4) return 1;
  return 0;
};

// Every answer tile gets its own colour and buddy so kids can tell the choices apart at a glance.
const optionThemes = [
  { color: '#f43f5e', dark: '#be123c', buddy: '🍓' },
  { color: '#3b82f6', dark: '#1d4ed8', buddy: '🐳' },
  { color: '#f59e0b', dark: '#b45309', buddy: '🌻' },
  { color: '#10b981', dark: '#047857', buddy: '🐸' },
  { color: '#8b5cf6', dark: '#6d28d9', buddy: '🦄' },
  { color: '#f97316', dark: '#c2410c', buddy: '🦊' },
];

const trueFalseThemes = {
  true: { color: '#10b981', dark: '#047857', buddy: '👍' },
  false: { color: '#f43f5e', dark: '#be123c', buddy: '👎' },
};

const getOptionTheme = (question, option, index) => {
  if (question.questionType === 'TRUE_FALSE') {
    const key = String(option.label || '').trim().toLowerCase();
    if (trueFalseThemes[key]) {
      return trueFalseThemes[key];
    }
  }
  return optionThemes[index % optionThemes.length];
};

// Keep answer rows even: 4 -> 2x2, 6 -> 3x2, 2 -> side by side. Odd leftovers are centred.
const getOptionColumns = (count) => {
  if (count <= 3) return Math.max(1, count);
  if (count === 4) return 2;
  return 3;
};

const cheers = ['Nice pick! ✨', 'Ooh, good one! 🌟', 'Locked in! 🔒', 'Great choice! 🎈', 'You got this! 💪'];

// The student only ever sees their own place, never anyone else's name or score.
const getRankBadge = (rank, canRetake) => {
  if (!rank) {
    return null;
  }
  if (rank.rank === 1) return { medal: '🥇', tier: 'gold', cheer: 'You are the top star of your class!' };
  if (rank.rank === 2) return { medal: '🥈', tier: 'silver', cheer: 'So close to the top. Amazing!' };
  if (rank.rank === 3) return { medal: '🥉', tier: 'bronze', cheer: 'You made the top 3. Woohoo!' };
  return {
    medal: '🌟',
    tier: 'star',
    cheer: canRetake ? 'Try again to climb even higher!' : 'Great effort! Keep practicing in the games.',
  };
};

const questionIntros = [
  'Hoot hoot! Let\'s go! 🚀',
  'You can do it! 💪',
  'Think carefully... 🤔',
  'You\'re doing great! 🌈',
  'Almost a superstar! ⭐',
  'Keep going, champ! 🏆',
];

const matchCheers = ['Match made! 🔗', 'Snap! Nice pair! ✨', 'Perfect match! 💞'];

// Floating background buddies. Fixed positions keep renders stable.
const skyItems = ['⭐', '🎈', 'A', '✨', '☁️', 'B', '🍭', '⭐', 'C', '🎈', '✨', '🌈'].map((symbol, i) => ({
  symbol,
  left: (i * 37 + 7) % 96,
  delay: -(i * 2.3),
  duration: 16 + (i % 5) * 3,
  size: 1.1 + (i % 4) * 0.45,
  letter: /^[A-Z]$/.test(symbol),
}));

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// Eases a number from 0 up to the target so scores "count up" on the result screen.
const useCountUp = (target, active, duration = 1100) => {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) {
      setValue(0);
      return undefined;
    }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, active, duration]);
  return value;
};

const confettiColors = ['#ec4899', '#fbbf24', '#3b82f6', '#10b981', '#8b5cf6', '#f97316'];
const confettiPieces = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 29) % 100,
  delay: (i % 10) * 0.12,
  duration: 2.2 + (i % 5) * 0.35,
  color: confettiColors[i % confettiColors.length],
}));

const formatFileSize = (bytes) => {
  if (!bytes && bytes !== 0) {
    return '';
  }
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const shuffle = (values) => {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export default function StudentClassModal({ studentClassInfo, studentMaterials = [], studentId, activeSection = 'materials', onNavigate }) {
  const [tab, setTab] = useState(activeSection === 'pretests' ? 'pretests' : 'materials');

  const [pretests, setPretests] = useState([]);
  const [pretestsLoading, setPretestsLoading] = useState(false);
  const [pretestsError, setPretestsError] = useState(null);

  const [mode, setMode] = useState('browse');
  const [takeData, setTakeData] = useState(null);
  const [takeLoading, setTakeLoading] = useState(false);
  const [takeError, setTakeError] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [matching, setMatching] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);
  const [cheer, setCheer] = useState(null);
  const [countdown, setCountdown] = useState(3);
  const [direction, setDirection] = useState('next');
  const [boost, setBoost] = useState(0);
  const [rankRevealed, setRankRevealed] = useState(false);
  const [viewingMaterial, setViewingMaterial] = useState(null);
  const closeViewer = useCallback(() => setViewingMaterial(null), []);

  const animatedScore = useCountUp(submitResult?.score ?? 0, mode === 'result' && Boolean(submitResult));

  const audioRef = useRef(null);

  useEffect(() => {
    setTab(activeSection === 'pretests' ? 'pretests' : 'materials');
  }, [activeSection]);

  const loadPretests = async () => {
    if (!studentClassInfo?.classId || !studentId) {
      return;
    }
    setPretestsLoading(true);
    setPretestsError(null);
    const result = await fetchStudentPretests(studentClassInfo.classId, studentId);
    setPretestsLoading(false);
    if (result.error) {
      setPretestsError(result.error.message || 'Failed to load pretests');
    } else {
      setPretests(Array.isArray(result.data) ? result.data : []);
    }
  };

  useEffect(() => {
    void loadPretests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, studentClassInfo?.classId]);

  useEffect(() => () => {
    audioRef.current?.pause();
  }, []);

  // 3, 2, 1, GO! before the first question.
  useEffect(() => {
    if (mode !== 'countdown') {
      return undefined;
    }
    playSound(countdown > 0 ? 'coin' : 'powerUp');
    const timer = setTimeout(() => {
      if (countdown > 0) {
        setCountdown((value) => value - 1);
      } else {
        setMode('taking');
      }
    }, countdown > 0 ? 750 : 650);
    return () => clearTimeout(timer);
  }, [mode, countdown]);

  // Ding for each star as it drops onto the result screen, then a fanfare.
  useEffect(() => {
    if (mode !== 'result' || !submitResult) {
      return undefined;
    }
    const earned = getStars(submitResult.score, submitResult.totalQuestions);
    const timers = [1, 2, 3]
      .filter((value) => value <= earned)
      .map((value) => setTimeout(() => playSound('sparkle'), 1300 + value * 250));
    timers.push(setTimeout(() => playSound(earned >= 2 ? 'victory' : 'heal'), 1300 + (earned + 1) * 250));
    return () => timers.forEach(clearTimeout);
  }, [mode, submitResult]);

  const playAudio = (url) => {
    if (!url) {
      return;
    }
    audioRef.current?.pause();
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.play().catch(() => {});
  };

  const currentQuestion = takeData?.questions?.[currentIndex] || null;

  const handleStartPretest = async (pretestId) => {
    setTakeError(null);
    setTakeLoading(true);
    const result = await fetchPretestForStudent(pretestId, studentId);
    setTakeLoading(false);

    if (result.error || !result.data) {
      setTakeError(result.error?.message || 'Failed to load pretest');
      return;
    }

    const data = result.data;
    const initialMatching = {};
    data.questions.forEach((question) => {
      if (question.questionType === 'MATCHING') {
        initialMatching[question.id] = {
          selected: null,
          pairs: {},
          rightPool: shuffle(question.options.map((option) => option.matchValue)),
        };
      }
    });

    setTakeData(data);
    setMatching(initialMatching);
    setAnswers({});
    setCurrentIndex(0);
    setSubmitResult(null);
    setCheer(null);
    setDirection('next');
    setRankRevealed(false);
    setCountdown(3);
    setMode('countdown');
  };

  const handleOptionSelect = (question, option) => {
    playSound('pop');
    playAudio(option.audioUrl);
    setCheer({ id: Date.now(), text: cheers[Math.floor(Math.random() * cheers.length)] });
    setAnswers((prev) => ({ ...prev, [question.id]: String(option.id) }));
  };

  const handleMatchLeftTap = (question, option) => {
    playAudio(option.audioUrl);
    setMatching((prev) => {
      const state = prev[question.id] || { selected: null, pairs: {}, rightPool: [] };
      if (state.pairs[option.id] != null) {
        const restPairs = { ...state.pairs };
        const releasedValue = restPairs[option.id];
        delete restPairs[option.id];
        return {
          ...prev,
          [question.id]: { ...state, selected: null, pairs: restPairs, rightPool: [...state.rightPool, releasedValue] },
        };
      }
      return { ...prev, [question.id]: { ...state, selected: option.id } };
    });
  };

  const handleMatchRightTap = (question, value) => {
    setMatching((prev) => {
      const state = prev[question.id];
      if (!state || state.selected == null) {
        return prev;
      }
      playSound('coin');
      setCheer({ id: Date.now(), text: matchCheers[Math.floor(Math.random() * matchCheers.length)] });
      return {
        ...prev,
        [question.id]: {
          ...state,
          pairs: { ...state.pairs, [state.selected]: value },
          rightPool: state.rightPool.filter((item) => item !== value),
          selected: null,
        },
      };
    });
  };

  const handleTextAnswer = (question, value) => {
    setAnswers((prev) => ({ ...prev, [question.id]: value }));
  };

  const isCurrentAnswered = () => {
    if (!currentQuestion) {
      return false;
    }
    if (currentQuestion.questionType === 'MATCHING') {
      const state = matching[currentQuestion.id];
      return Boolean(state) && Object.keys(state.pairs).length === currentQuestion.options.length;
    }
    if (currentQuestion.questionType === 'IDENTIFICATION' || currentQuestion.questionType === 'FILL_BLANK') {
      return Boolean((answers[currentQuestion.id] || '').trim());
    }
    return Boolean(answers[currentQuestion.id]);
  };

  const handleSubmit = async () => {
    const answerList = takeData.questions.map((question) => ({
      questionId: question.id,
      responseText: question.questionType === 'MATCHING'
        ? JSON.stringify(matching[question.id]?.pairs || {})
        : (answers[question.id] || ''),
    }));

    setSubmitting(true);
    setMode('checking');
    // A short pause builds suspense while Hoot "checks" the answers.
    const [result] = await Promise.all([
      submitPretestAttempt(takeData.id, studentId, { answers: answerList }),
      wait(1600),
    ]);
    setSubmitting(false);

    if (result.error || !result.data) {
      setTakeError(result.error?.message || 'Could not submit your answers. Please try again.');
      setMode('taking');
      return;
    }
    setTakeError(null);
    setSubmitResult(result.data);
    setMode('result');
  };

  const handleNext = () => {
    if (currentIndex < takeData.questions.length - 1) {
      playSound('coin');
      setBoost((value) => value + 1);
      setCheer(null);
      setDirection('next');
      setCurrentIndex((index) => index + 1);
    } else {
      void handleSubmit();
    }
  };

  const handlePrevious = () => {
    setCheer(null);
    setDirection('back');
    setCurrentIndex((index) => Math.max(0, index - 1));
  };

  const handleBackToBrowse = () => {
    setMode('browse');
    setTakeData(null);
    setCurrentIndex(0);
    setAnswers({});
    setMatching({});
    setSubmitResult(null);
    setTakeError(null);
    setCheer(null);
    void loadPretests();
  };

  const handleRevealRank = () => {
    playSound('levelUp');
    setRankRevealed(true);
  };

  const teacherName = [studentClassInfo.teacherFirstName, studentClassInfo.teacherLastName].filter(Boolean).join(' ') || 'your teacher';
  const completedPretests = pretests.filter((pretest) => pretest.latestAttempt).length;
  const totalQuestions = takeData?.questions?.length || 0;

  const renderMaterials = () => (
    <div className="sc-material-grid">
      {studentMaterials.map((material, index) => {
        const info = getMaterialInfo(material);
        return (
          <article key={material.id} className={`sc-material sc-type-${info.key}`} style={{ '--i': index }}>
            <span className="sc-material-icon" aria-hidden="true">{info.icon}</span>
            <div className="sc-material-copy">
              <span className="sc-material-type">{info.label}</span>
              <strong>{material.title || material.fileName}</strong>
              {material.fileSize ? <span className="sc-material-size">{formatFileSize(material.fileSize)}</span> : null}
            </div>
            <div className="sc-material-actions">
              {material.viewUrl || material.downloadUrl ? (
                <button type="button" className="sc-btn sc-open" onClick={() => setViewingMaterial(material)}>
                  {openLabels[info.key] || '👀 Open'}
                </button>
              ) : (
                <span className="sc-btn sc-btn-disabled">Unavailable</span>
              )}
              {material.downloadUrl && (
                <a
                  className="sc-download-mini"
                  href={material.downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  download={getDownloadName(material)}
                  title="Download"
                  aria-label={`Download ${material.title || material.fileName}`}
                >
                  ⬇
                </a>
              )}
            </div>
          </article>
        );
      })}
      {studentMaterials.length === 0 && (
        <div className="sc-empty">
          <span aria-hidden="true">📭</span>
          <strong>No materials yet</strong>
          <p>Your teacher hasn&apos;t shared any files. Check back soon!</p>
        </div>
      )}
    </div>
  );

  const renderPretests = () => (
    <div className="sc-quest-list">
      {pretestsLoading && <p className="sc-note">⏳ Loading pretests...</p>}
      {pretestsError && <p className="sc-note sc-note-bad">{pretestsError}</p>}
      {takeError && <p className="sc-note sc-note-bad">{takeError}</p>}

      {!pretestsLoading && pretests.map((pretest, index) => {
        const attempt = pretest.bestAttempt || pretest.latestAttempt;
        const stars = attempt ? getStars(attempt.score, attempt.totalQuestions) : 0;
        const canAttempt = pretest.canAttempt !== false;
        const badge = getRankBadge(pretest.rank, canAttempt);
        return (
          <article
            key={pretest.id}
            className={`sc-quest ${attempt ? 'done' : ''}${canAttempt ? '' : ' locked'}`}
            style={{ '--i': index }}
          >
            {!attempt && canAttempt && <span className="sc-quest-new" aria-hidden="true">NEW!</span>}
            <span className="sc-quest-icon" aria-hidden="true">
              {attempt ? (badge?.medal || '🏅') : '📝'}
              <b className="sc-quest-num">{index + 1}</b>
            </span>
            <div className="sc-quest-copy">
              <span className="sc-quest-label">Quest {index + 1}</span>
              <strong>{pretest.title}</strong>
              {pretest.description && <p>{pretest.description}</p>}
              <div className="sc-quest-chips">
                <span>❓ {pretest.questionCount} question{pretest.questionCount === 1 ? '' : 's'}</span>
                {attempt ? <span>⭐ Best: {attempt.score}/{attempt.totalQuestions}</span> : <span>✨ New!</span>}
                {pretest.allowRetakes === false
                  ? <span className="sc-chip-once">🎯 Only 1 try</span>
                  : <span className="sc-chip-retake">🔁 Retakes OK</span>}
              </div>
              {badge && (
                <div className={`sc-rank-pill sc-rank-${badge.tier}`} title="Only you can see your rank">
                  <span aria-hidden="true">{badge.medal}</span>
                  <b>Your rank: #{pretest.rank.rank}</b>
                  <small>of {pretest.rank.totalRanked}</small>
                  <i aria-hidden="true">🤫</i>
                </div>
              )}
            </div>
            <div className="sc-quest-side">
              {attempt ? (
                <div className="sc-stars" aria-label={`${stars} of 3 stars`}>
                  {[1, 2, 3].map((value) => (
                    <span key={value} className={value <= stars ? 'earned' : ''}>★</span>
                  ))}
                </div>
              ) : null}
              {canAttempt ? (
                <button
                  type="button"
                  className={`sc-btn ${attempt ? 'sc-btn-soft' : 'sc-pulse'}`}
                  onClick={() => handleStartPretest(pretest.id)}
                  disabled={takeLoading}
                >
                  {attempt ? '↻ Try Again' : '▶ Start Quest'}
                </button>
              ) : (
                <span className="sc-btn sc-btn-locked" title="Your teacher allows only one try for this quest">
                  🔒 Finished
                </span>
              )}
            </div>
          </article>
        );
      })}

      {!pretestsLoading && pretests.length === 0 && (
        <div className="sc-empty">
          <span aria-hidden="true">🗒️</span>
          <strong>No pretests yet</strong>
          <p>When your teacher adds a pretest, it will show up here as a quest.</p>
        </div>
      )}
    </div>
  );

  const renderTaking = () => (
    <section className="sc-take">
      <div className="sc-take-head">
        <div>
          <span className="sc-kicker sc-kicker-dark">📝 {takeData.title}</span>
          <strong>Question {currentIndex + 1} of {totalQuestions}</strong>
        </div>
        {boost > 0 && <span key={boost} className="sc-boost" aria-hidden="true">+1 ⭐</span>}
        <button type="button" className="sc-btn sc-btn-soft" onClick={handleBackToBrowse}>
          ✕ Exit
        </button>
      </div>

      <div className="sc-take-track" aria-hidden="true">
        <div className="sc-take-fill" style={{ width: `${((currentIndex + 1) / totalQuestions) * 100}%` }}>
          <span className="sc-take-runner">🚀</span>
        </div>
        <span className="sc-take-goal">🏁</span>
      </div>

      <div key={currentQuestion.id} className={`sc-question sc-dir-${direction}`}>
        <div className="sc-buddy-row">
          <span key={`owl-${cheer?.id || currentIndex}`} className="sc-buddy" aria-hidden="true">🦉</span>
          <span key={`say-${cheer?.id || currentIndex}`} className="sc-buddy-bubble" role="status">
            {cheer ? cheer.text : questionIntros[currentIndex % questionIntros.length]}
          </span>
        </div>
        <p className="sc-question-prompt">{currentQuestion.promptText}</p>

        {currentQuestion.audioUrl && (
          <button type="button" className="sc-listen" onClick={() => playAudio(currentQuestion.audioUrl)}>
            🔊 Listen
          </button>
        )}

        {(currentQuestion.questionType === 'MULTIPLE_CHOICE' || currentQuestion.questionType === 'TRUE_FALSE') && (
          <div
            className={`sc-options sc-cols-${getOptionColumns(currentQuestion.options.length)}${answers[currentQuestion.id] ? ' has-pick' : ''}${currentQuestion.questionType === 'TRUE_FALSE' ? ' sc-options-tf' : ''}`}
            role="radiogroup"
            aria-label="Answer choices"
          >
            {currentQuestion.options.map((option, index) => {
              const theme = getOptionTheme(currentQuestion, option, index);
              const isSelected = answers[currentQuestion.id] === String(option.id);
              const isTrueFalse = currentQuestion.questionType === 'TRUE_FALSE';
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`sc-option${isSelected ? ' selected' : ''}`}
                  style={{ '--i': index, '--opt': theme.color, '--opt-dark': theme.dark }}
                  onClick={() => handleOptionSelect(currentQuestion, option)}
                >
                  <span className="sc-option-badge" aria-hidden="true">
                    {isTrueFalse ? theme.buddy : String.fromCharCode(65 + index)}
                  </span>
                  <span className="sc-option-label">{option.label}</span>
                  {option.audioUrl ? <span className="sc-option-audio" aria-label="Has sound">🔊</span> : null}
                  {!isTrueFalse && <span className="sc-option-buddy" aria-hidden="true">{theme.buddy}</span>}
                  {isSelected && (
                    <>
                      <span className="sc-option-check" aria-hidden="true">✓</span>
                      <span className="sc-option-sparks" aria-hidden="true">
                        <i>✦</i><i>✦</i><i>✦</i><i>✦</i>
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        )}


        {currentQuestion.questionType === 'MATCHING' && (
          <div className="sc-matching">
            <div className="sc-match-column">
              <span className="sc-match-hint">1️⃣ Tap a word</span>
              {currentQuestion.options.map((option) => {
                const state = matching[currentQuestion.id];
                const isMatched = state?.pairs?.[option.id] != null;
                const isSelected = state?.selected === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`sc-match-chip${isSelected ? ' active' : ''}${isMatched ? ' matched' : ''}`}
                    onClick={() => handleMatchLeftTap(currentQuestion, option)}
                  >
                    {option.label}
                    {isMatched ? ` → ${state.pairs[option.id]}` : ''}
                  </button>
                );
              })}
            </div>

            <div className="sc-match-column">
              <span className="sc-match-hint">2️⃣ Tap its match</span>
              {(matching[currentQuestion.id]?.rightPool || []).map((value) => (
                <button
                  key={value}
                  type="button"
                  className="sc-match-chip"
                  onClick={() => handleMatchRightTap(currentQuestion, value)}
                  disabled={!matching[currentQuestion.id]?.selected}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
        )}

        {(currentQuestion.questionType === 'IDENTIFICATION' || currentQuestion.questionType === 'FILL_BLANK') && (
          <input
            type="text"
            className="sc-text-input"
            value={answers[currentQuestion.id] || ''}
            onChange={(event) => handleTextAnswer(currentQuestion, event.target.value)}
            placeholder="✏️ Type your answer"
          />
        )}
      </div>

      {takeError && <p className="sc-note sc-note-bad">{takeError}</p>}

      <div className="sc-take-nav">
        {currentIndex > 0 ? (
          <button type="button" className="sc-btn sc-btn-soft" onClick={handlePrevious}>
            ‹ Back
          </button>
        ) : <span />}
        <button
          type="button"
          className="sc-btn"
          onClick={handleNext}
          disabled={!isCurrentAnswered() || submitting}
        >
          {submitting ? '⏳ Submitting...' : currentIndex === totalQuestions - 1 ? '🏁 Submit' : 'Next ›'}
        </button>
      </div>
    </section>
  );

  const renderResult = () => {
    const stars = getStars(submitResult.score, submitResult.totalQuestions);
    const canRetake = submitResult.canRetake !== false;
    const badge = getRankBadge(submitResult.rank, canRetake);
    const podium = rankRevealed && submitResult.rank && submitResult.rank.rank <= 3;
    const titles = ['Keep practicing!', 'Good try!', 'Great job!', 'Perfect score!'];
    const emojis = ['💪', '👍', '🎉', '🏆'];

    return (
      <section className="sc-result">
        {stars >= 2 || podium ? (
          <div className="sc-confetti" aria-hidden="true">
            {confettiPieces.map((piece, i) => (
              <span
                key={i}
                style={{
                  left: `${piece.left}%`,
                  background: piece.color,
                  animationDelay: `${piece.delay}s`,
                  animationDuration: `${piece.duration}s`,
                }}
              />
            ))}
          </div>
        ) : null}
        <span className="sc-result-emoji" aria-hidden="true">{emojis[stars]}</span>
        <span className="sc-kicker sc-kicker-dark">{takeData.title} complete</span>
        <h1>{titles[stars]}</h1>
        <div className="sc-stars sc-stars-big" aria-label={`${stars} of 3 stars`}>
          {[1, 2, 3].map((value) => (
            <span key={value} className={value <= stars ? 'earned' : ''} style={{ '--i': value }}>★</span>
          ))}
        </div>
        <p className="sc-result-score">
          You scored <strong className="sc-count">{animatedScore}</strong> / <strong>{submitResult.totalQuestions}</strong>
        </p>
        {badge && !rankRevealed && (
          <button type="button" className="sc-chest" onClick={handleRevealRank}>
            <span className="sc-chest-box" aria-hidden="true">🎁</span>
            <span className="sc-chest-text">Tap the gift to see your rank!</span>
          </button>
        )}
        {badge && rankRevealed && (
          <div className={`sc-rank-card sc-rank-${badge.tier}`}>
            <span className="sc-rank-burst" aria-hidden="true" />
            <span className="sc-rank-medal" aria-hidden="true">{badge.medal}</span>
            <div>
              <span className="sc-rank-kicker">Your class rank</span>
              <strong>
                #{submitResult.rank.rank} <small>of {submitResult.rank.totalRanked}</small>
              </strong>
              <p>{badge.cheer}</p>
            </div>
            <span className="sc-rank-secret">🤫 Only you can see this</span>
          </div>
        )}
        <div className="sc-result-list">
          {takeData.questions.map((question, index) => {
            const outcome = submitResult.results.find((entry) => entry.questionId === question.id);
            return (
              <div
                key={question.id}
                className={`sc-result-item ${outcome?.correct ? 'correct' : 'incorrect'}`}
                style={{ '--i': index }}
              >
                <span>{index + 1}. {question.promptText}</span>
                <b>{outcome?.correct ? '✓' : '✗'}</b>
              </div>
            );
          })}
        </div>
        <div className="sc-result-actions">
          <button type="button" className="sc-btn sc-btn-soft" onClick={handleBackToBrowse}>
            🏫 Back to Class
          </button>
          {canRetake ? (
            <button type="button" className="sc-btn" onClick={() => handleStartPretest(takeData.id)}>
              ↻ Try Again
            </button>
          ) : (
            <span className="sc-btn sc-btn-locked">🔒 One try only</span>
          )}
        </div>
      </section>
    );
  };

  return (
    <section className="sc-page" aria-label="Your class">
      <div className="sc-sky" aria-hidden="true">
        {skyItems.map((item, i) => (
          <span
            key={i}
            className={item.letter ? 'sc-sky-letter' : ''}
            style={{
              left: `${item.left}%`,
              fontSize: `${item.size}rem`,
              animationDelay: `${item.delay}s`,
              animationDuration: `${item.duration}s`,
            }}
          >
            {item.symbol}
          </span>
        ))}
      </div>

      <header className="sc-hero">
        <span className="sc-hero-icon" aria-hidden="true">🏫</span>
        <div className="sc-hero-copy">
          <span className="sc-kicker">⛺ Class Camp</span>
          <h1>{studentClassInfo.className}</h1>
          <p>👩‍🏫 Materials and pretests shared by {teacherName}</p>
        </div>
        <div className="sc-hero-stats">
          <div>
            <strong key={studentMaterials.length} className="sc-pop">📚 {studentMaterials.length}</strong>
            <span>Materials</span>
          </div>
          <div>
            <strong key={`${completedPretests}-${pretests.length}`} className="sc-pop">🏅 {completedPretests}/{pretests.length}</strong>
            <span>Quests done</span>
          </div>
        </div>
        <button type="button" className="sc-back" onClick={() => onNavigate('dashboard')}>
          ← Dashboard
        </button>
      </header>

      {mode === 'browse' && (
        <>
          <div className="sc-tabs" role="tablist" aria-label="Class content">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'materials'}
              className={`sc-tab${tab === 'materials' ? ' active' : ''}`}
              onClick={() => onNavigate('class', 'materials')}
            >
              <span className="sc-tab-icon" aria-hidden="true">📚</span>
              <span>
                <strong>Materials</strong>
                <small>Lessons and files from your teacher</small>
              </span>
              <b className="sc-tab-count">{studentMaterials.length}</b>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'pretests'}
              className={`sc-tab${tab === 'pretests' ? ' active' : ''}`}
              onClick={() => onNavigate('class', 'pretests')}
            >
              <span className="sc-tab-icon" aria-hidden="true">📝</span>
              <span>
                <strong>Pretests</strong>
                <small>Take quests and beat your best score</small>
              </span>
              <b className="sc-tab-count">{pretests.length}</b>
            </button>
          </div>

          <div className="sc-guide">
            <span className="sc-buddy" aria-hidden="true">🦉</span>
            <span key={tab} className="sc-buddy-bubble">
              {tab === 'materials'
                ? 'Hoot! Here are lessons from your teacher. Take a peek! 📚'
                : pretests.length > 0 && completedPretests === pretests.length
                  ? 'WOW! You finished every quest! You\'re a superstar! 🏆'
                  : 'Pick a quest and earn shiny stars! ⭐⭐⭐'}
            </span>
          </div>

          <div key={tab} className="sc-stage">
            {tab === 'materials' ? renderMaterials() : renderPretests()}
          </div>
        </>
      )}

      {viewingMaterial && (
        <MaterialViewer
          material={viewingMaterial}
          info={getMaterialInfo(viewingMaterial)}
          downloadName={getDownloadName(viewingMaterial)}
          onClose={closeViewer}
        />
      )}

      {mode === 'countdown' && (
        <button type="button" className="sc-overlay sc-countdown" onClick={() => setMode('taking')} aria-label="Start now">
          <span className="sc-countdown-title">{takeData?.title}</span>
          <span key={countdown} className={`sc-countdown-num${countdown === 0 ? ' go' : ''}`}>
            {countdown > 0 ? countdown : 'GO!'}
          </span>
          <span className="sc-countdown-hint">Get ready... (tap to skip)</span>
        </button>
      )}

      {mode === 'checking' && (
        <div className="sc-overlay sc-checking" role="status">
          <span className="sc-checking-owl" aria-hidden="true">🦉</span>
          <strong>Hoot is checking your answers</strong>
          <span className="sc-checking-dots" aria-hidden="true"><i /><i /><i /></span>
        </div>
      )}

      {mode === 'taking' && takeData && currentQuestion && renderTaking()}
      {mode === 'result' && submitResult && takeData && renderResult()}
    </section>
  );
}
