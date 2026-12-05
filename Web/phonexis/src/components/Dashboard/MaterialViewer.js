import { useEffect, useRef, useState } from 'react';

// Word and PowerPoint can't be shown by browsers on their own, so they go through
// Microsoft's free embedded Office viewer (it fetches the file from its temporary link).
const officeViewerUrl = (url) => `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;

export default function MaterialViewer({ material, info, downloadName, onClose }) {
  const closeRef = useRef(null);
  const [frameLoaded, setFrameLoaded] = useState(false);
  const url = material.viewUrl;

  useEffect(() => {
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const renderBody = () => {
    if (!url) {
      return (
        <div className="mv-message">
          <span aria-hidden="true">😕</span>
          <strong>This file can&apos;t be opened right now.</strong>
          <p>Please try again later or ask your teacher.</p>
        </div>
      );
    }

    if (info.key === 'mp4') {
      // eslint-disable-next-line jsx-a11y/media-has-caption
      return <video className="mv-video" src={url} controls autoPlay playsInline controlsList="nodownload" />;
    }

    if (info.key === 'mp3') {
      return (
        <div className="mv-audio">
          <span className="mv-record" aria-hidden="true">🎵</span>
          <strong>{material.title || material.fileName}</strong>
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio src={url} controls autoPlay controlsList="nodownload" />
        </div>
      );
    }

    if (info.key === 'pdf' || info.key === 'doc' || info.key === 'ppt') {
      const src = info.key === 'pdf' ? `${url}#toolbar=1&view=FitH` : officeViewerUrl(url);
      return (
        <div className="mv-frame-wrap">
          {!frameLoaded && (
            <div className="mv-loading" role="status">
              <span className="mv-loading-owl" aria-hidden="true">🦉</span>
              <strong>Opening your {info.label.toLowerCase()}...</strong>
            </div>
          )}
          <iframe
            className="mv-frame"
            src={src}
            title={material.title || material.fileName}
            onLoad={() => setFrameLoaded(true)}
            allow="fullscreen"
          />
        </div>
      );
    }

    return (
      <div className="mv-message">
        <span aria-hidden="true">📁</span>
        <strong>This file type can&apos;t be previewed.</strong>
        <p>Use the download button to open it.</p>
      </div>
    );
  };

  return (
    <div className="mv-backdrop" onClick={onClose} role="presentation">
      <div
        className={`mv-dialog sc-type-${info.key}`}
        role="dialog"
        aria-modal="true"
        aria-label={material.title || material.fileName}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="mv-head">
          <span className="mv-icon" aria-hidden="true">{info.icon}</span>
          <div className="mv-title">
            <span>{info.label}</span>
            <strong>{material.title || material.fileName}</strong>
          </div>
          {url && (
            <a className="mv-tool" href={url} target="_blank" rel="noreferrer" title="Open in a new tab" aria-label="Open in a new tab">
              ↗
            </a>
          )}
          {material.downloadUrl && (
            <a
              className="mv-tool"
              href={material.downloadUrl}
              download={downloadName}
              target="_blank"
              rel="noreferrer"
              title="Download"
              aria-label="Download"
            >
              ⬇
            </a>
          )}
          <button ref={closeRef} type="button" className="mv-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <div className="mv-body">{renderBody()}</div>
      </div>
    </div>
  );
}
