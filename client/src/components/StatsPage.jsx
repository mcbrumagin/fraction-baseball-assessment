import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PlayerTable from './PlayerTable';
import PlayerModal from './PlayerModal';
import EditModal from './EditModal';

function StatsPage() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });
  const [sort, setSort] = useState({ field: 'hits', order: 'desc' });
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [editingPlayer, setEditingPlayer] = useState(null);

  const fetchPlayers = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        sort: sort.field,
        order: sort.order
      });
      
      const response = await fetch(`/api/players?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch players');
      }
      
      const data = await response.json();
      setPlayers(data.data);
      setPagination(prev => ({
        ...prev,
        total: data.pagination.total,
        totalPages: data.pagination.totalPages
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlayers();
  }, [pagination.page, sort]);

  const handleSort = (field) => {
    setSort(prev => ({
      field,
      order: prev.field === field && prev.order === 'desc' ? 'asc' : 'desc'
    }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const handlePlayerClick = (player) => {
    setSelectedPlayer(player);
  };

  const handleEditClick = (player, e) => {
    e.stopPropagation();
    setEditingPlayer(player);
  };

  const handleEditSave = async (updatedPlayer) => {
    try {
      const response = await fetch(`/api/players/${updatedPlayer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPlayer)
      });
      
      if (!response.ok) {
        throw new Error('Failed to update player');
      }
      
      setEditingPlayer(null);
      fetchPlayers();
    } catch (err) {
      alert('Error updating player: ' + err.message);
    }
  };

  return (
    <div className="stats-page-wrapper">
      <main className="container stats-page">
        <header className="stats-header">
          <Link to="/" className="back-link">← Back to Home</Link>
          <div>
            <h1>Player Statistics</h1>
            <p>Career statistics for legendary baseball players</p>
          </div>
        </header>

        {error && (
          <article aria-label="Error" className="error-card">
            <p>{error}</p>
            <button onClick={fetchPlayers}>Retry</button>
          </article>
        )}

        {loading ? (
          <div className="loading">
            <div className="spinner" aria-label="Loading"></div>
          </div>
        ) : (
          <>
            <PlayerTable
              players={players}
              sort={sort}
              onSort={handleSort}
              onPlayerClick={handlePlayerClick}
              onEditClick={handleEditClick}
            />

            <div className="pagination">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page <= 1}
              >
                Previous
              </button>
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
              >
                Next
              </button>
            </div>
          </>
        )}

        {selectedPlayer && (
          <PlayerModal
            player={selectedPlayer}
            onClose={() => setSelectedPlayer(null)}
          />
        )}

        {editingPlayer && (
          <EditModal
            player={editingPlayer}
            onClose={() => setEditingPlayer(null)}
            onSave={handleEditSave}
          />
        )}
      </main>
    </div>
  );
}

export default StatsPage;
