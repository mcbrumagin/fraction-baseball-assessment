import { useState, useEffect, useRef } from 'react';

function EditModal({ player, onClose, onSave, error }) {
  const dialogRef = useRef(null);
  const [formData, setFormData] = useState({
    position: player.position || '',
    games: player.games || 0,
    at_bat: player.at_bat || 0,
    runs: player.runs || 0,
    hits: player.hits || 0,
    doubles: player.doubles || 0,
    triples: player.triples || 0,
    home_runs: player.home_runs || 0,
    rbi: player.rbi || 0,
    walks: player.walks || 0,
    strikeouts: player.strikeouts || 0,
    stolen_bases: player.stolen_bases || 0,
    caught_stealing: player.caught_stealing || 0,
    avg: player.avg || 0,
    obp: player.obp || 0,
    slg: player.slg || 0,
    ops: player.ops || 0,
  });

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

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) || 0 : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ id: player.id, ...formData });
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
          <h2>Edit: {player.player_name}</h2>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="edit-form">
            <label>
              Position
              <input
                type="text"
                name="position"
                value={formData.position}
                onChange={handleChange}
              />
            </label>

            <label>
              Games
              <input
                type="number"
                name="games"
                value={formData.games}
                onChange={handleChange}
              />
            </label>

            <label>
              At Bats
              <input
                type="number"
                name="at_bat"
                value={formData.at_bat}
                onChange={handleChange}
              />
            </label>

            <label>
              Runs
              <input
                type="number"
                name="runs"
                value={formData.runs}
                onChange={handleChange}
              />
            </label>

            <label>
              Hits
              <input
                type="number"
                name="hits"
                value={formData.hits}
                onChange={handleChange}
              />
            </label>

            <label>
              Doubles
              <input
                type="number"
                name="doubles"
                value={formData.doubles}
                onChange={handleChange}
              />
            </label>

            <label>
              Triples
              <input
                type="number"
                name="triples"
                value={formData.triples}
                onChange={handleChange}
              />
            </label>

            <label>
              Home Runs
              <input
                type="number"
                name="home_runs"
                value={formData.home_runs}
                onChange={handleChange}
              />
            </label>

            <label>
              RBI
              <input
                type="number"
                name="rbi"
                value={formData.rbi}
                onChange={handleChange}
              />
            </label>

            <label>
              Walks
              <input
                type="number"
                name="walks"
                value={formData.walks}
                onChange={handleChange}
              />
            </label>

            <label>
              Strikeouts
              <input
                type="number"
                name="strikeouts"
                value={formData.strikeouts}
                onChange={handleChange}
              />
            </label>

            <label>
              Stolen Bases
              <input
                type="number"
                name="stolen_bases"
                value={formData.stolen_bases}
                onChange={handleChange}
              />
            </label>

            <label>
              AVG
              <input
                type="number"
                name="avg"
                value={formData.avg}
                onChange={handleChange}
                step="0.001"
              />
            </label>

            <label>
              OBP
              <input
                type="number"
                name="obp"
                value={formData.obp}
                onChange={handleChange}
                step="0.001"
              />
            </label>

            <label>
              SLG
              <input
                type="number"
                name="slg"
                value={formData.slg}
                onChange={handleChange}
                step="0.001"
              />
            </label>

            <label>
              OPS
              <input
                type="number"
                name="ops"
                value={formData.ops}
                onChange={handleChange}
                step="0.001"
              />
            </label>

          </div>

          {error && (
            <p className="edit-error">{error}</p>
          )}

          <footer style={{ marginTop: '1rem' }}>
            <button type="button" className="secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit">Save Changes</button>
          </footer>
        </form>

        <small className="edit-note">
          Note: Changes are saved locally. The external data source does not support updates.
        </small>
      </article>
    </dialog>
  );
}

export default EditModal;
