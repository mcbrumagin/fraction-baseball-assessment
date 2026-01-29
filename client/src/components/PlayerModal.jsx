import { useState, useEffect, useRef } from 'react';

function PlayerModal({ player, onClose }) {
  const [description, setDescription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    const fetchDescription = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const response = await fetch(`/api/players/${player.id}/description`);
        if (!response.ok) {
          throw new Error('Failed to fetch description');
        }
        const data = await response.json();
        setDescription(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDescription();
  }, [player.id]);

  // Close on click outside (backdrop click)
  const handleBackdropClick = (e) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const getCacheLabel = () => {
    if (!description) return null;
    if (description.stale) return { text: 'Cached (stale)', class: 'stale' };
    if (description.fromCache) return { text: 'Cached', class: 'fresh' };
    return { text: 'Generated Now', class: 'new' };
  };

  const cacheLabel = getCacheLabel();

  // Generate initials for fallback avatar
  const getInitials = (name) => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return parts[0][0] + parts[1][0];
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <dialog open ref={dialogRef} onClick={handleBackdropClick}>
      <article>
        <header>
          <button 
            aria-label="Close" 
            rel="prev" 
            onClick={onClose}
          ></button>
          <div className="player-header">
            {player.image_url ? (
              <img 
                src={player.image_url} 
                alt={player.player_name}
                className="player-image-large"
              />
            ) : (
              <div className="player-avatar-large">
                {getInitials(player.player_name)}
              </div>
            )}
            <div className="player-header-info">
              <h2>{player.player_name}</h2>
              <p><em>{player.position}</em></p>
            </div>
          </div>

          {/* Image attribution */}
          {player.source_page && (
            <p className="image-attribution">
              Photo: <a href={player.source_page} target="_blank" rel="noopener noreferrer">
                Wikimedia Commons
              </a>
              {player.license && ` (${player.license})`}
            </p>
          )}
        </header>

        <div className="stats-grid">
          <div className="stat-item">
            <div className="label">Games</div>
            <div className="value">{player.games?.toLocaleString()}</div>
          </div>
          <div className="stat-item">
            <div className="label">Hits</div>
            <div className="value">{player.hits?.toLocaleString()}</div>
          </div>
          <div className="stat-item">
            <div className="label">Home Runs</div>
            <div className="value">{player.home_runs?.toLocaleString()}</div>
          </div>
          <div className="stat-item">
            <div className="label">RBI</div>
            <div className="value">{player.rbi?.toLocaleString()}</div>
          </div>
          <div className="stat-item">
            <div className="label">AVG</div>
            <div className="value">{Number(player.avg)?.toFixed(3)}</div>
          </div>
          <div className="stat-item">
            <div className="label">OBP</div>
            <div className="value">{Number(player.obp)?.toFixed(3)}</div>
          </div>
          <div className="stat-item">
            <div className="label">SLG</div>
            <div className="value">{Number(player.slg)?.toFixed(3)}</div>
          </div>
          <div className="stat-item">
            <div className="label">OPS</div>
            <div className="value">{Number(player.ops)?.toFixed(3)}</div>
          </div>
          <div className="stat-item">
            <div className="label">Walks</div>
            <div className="value">{player.walks?.toLocaleString()}</div>
          </div>
          <div className="stat-item">
            <div className="label">Strikeouts</div>
            <div className="value">{player.strikeouts?.toLocaleString()}</div>
          </div>
          <div className="stat-item">
            <div className="label">Stolen Bases</div>
            <div className="value">{player.stolen_bases?.toLocaleString()}</div>
          </div>
          <div className="stat-item">
            <div className="label">Doubles</div>
            <div className="value">{player.doubles?.toLocaleString()}</div>
          </div>
          <div className="stat-item">
            <div className="label">Hits/Game</div>
            <div className="value">{player.games > 0 ? (player.hits / player.games).toFixed(3) : '0.000'}</div>
          </div>
        </div>

        <hr />

        <div className="about-header">
          <h3>About</h3>
          {!loading && !error && cacheLabel && (
            <span className={`cache-indicator ${cacheLabel.class}`}>
              {cacheLabel.text}
            </span>
          )}
        </div>
        
        {loading ? (
          <div className="generating-text">
            {"Generating with Gemini...".split('').map((char, i) => (
              <span key={i} style={{ animationDelay: `${i * 0.05}s` }}>
                {char === ' ' ? '\u00A0' : char}
              </span>
            ))}
          </div>
        ) : error ? (
          <p style={{ color: 'var(--pico-del-color)' }}>{error}</p>
        ) : (
          <div className="description-container">
            <p className="description">{description?.description}</p>
          </div>
        )}

        

        {/* LLM description reference */}
        {description?.description && (
          <p className="description-attribution">
            Generated by Google Gemini {description?.generated_date ?
            `on ${new Date(description?.generated_date).toLocaleDateString()}` : ''}
          </p>
        )}
      
      </article>
    </dialog>
  );
}

export default PlayerModal;
