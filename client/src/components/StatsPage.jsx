import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PlayerTable from './PlayerTable';
import PlayerModal from './PlayerModal';
import EditModal from './EditModal';

function StatsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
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
  const [editingPlayer, setEditingPlayer] = useState(null);

  // Get selected player ID from URL
  const selectedPlayerId = searchParams.get('player');

  // Find selected player from loaded players, or fetch if needed
  const selectedPlayer = useMemo(() => {
    if (!selectedPlayerId) return null;
    return players.find(p => p.id === parseInt(selectedPlayerId)) || null;
  }, [selectedPlayerId, players]);

  // Track if we need to fetch a specific player that's not in current page
  const [fetchedPlayer, setFetchedPlayer] = useState(null);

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

  // Fetch specific player if selected but not in current page
  useEffect(() => {
    const fetchSpecificPlayer = async () => {
      if (selectedPlayerId && !selectedPlayer && !loading) {
        try {
          const response = await fetch(`/api/players/${selectedPlayerId}`);
          if (response.ok) {
            const player = await response.json();
            setFetchedPlayer(player);
          }
        } catch (err) {
          console.error('Failed to fetch player:', err);
        }
      }
    };
    fetchSpecificPlayer();
  }, [selectedPlayerId, selectedPlayer, loading]);

  // Clear fetched player when URL changes to no player
  useEffect(() => {
    if (!selectedPlayerId) {
      setFetchedPlayer(null);
    }
  }, [selectedPlayerId]);

  // Client-side computed fields that can't be sorted on the server
  const clientSortFields = ['hits_per_game'];

  useEffect(() => {
    // Only refetch if sorting by a server-side field
    if (!clientSortFields.includes(sort.field)) {
      fetchPlayers();
    }
  }, [pagination.page, sort]);

  // Sort players client-side for computed fields
  const sortedPlayers = useMemo(() => {
    if (!clientSortFields.includes(sort.field)) {
      return players;
    }
    
    return [...players].sort((a, b) => {
      const aValue = a.games > 0 ? a.hits / a.games : 0;
      const bValue = b.games > 0 ? b.hits / b.games : 0;
      return sort.order === 'desc' ? bValue - aValue : aValue - bValue;
    });
  }, [players, sort]);

  const handleSort = (field) => {
    setSort(prev => ({
      field,
      order: prev.field === field && prev.order === 'desc' ? 'asc' : 'desc'
    }));
    // Only reset page for server-side sorts
    if (!clientSortFields.includes(field)) {
      setPagination(prev => ({ ...prev, page: 1 }));
    }
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const handlePlayerClick = (player) => {
    // Add player to URL history
    setSearchParams({ player: player.id });
  };

  const handleCloseModal = () => {
    // Remove player from URL (goes back in history conceptually, but we just clear the param)
    setSearchParams({});
    setFetchedPlayer(null);
  };

  const handleEditClick = (player, e) => {
    e.stopPropagation();
    setEditingPlayer(player);
  };

  const [saveError, setSaveError] = useState(null);

  const handleEditSave = async (updatedPlayer) => {
    setSaveError(null);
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
      setSaveError(err.message);
    }
  };

  // Use fetched player if selected player not in current page
  const displayPlayer = selectedPlayer || fetchedPlayer;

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
              players={sortedPlayers}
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

        {displayPlayer && (
          <PlayerModal
            player={displayPlayer}
            onClose={handleCloseModal}
          />
        )}

        {editingPlayer && (
          <EditModal
            player={editingPlayer}
            onClose={() => { setEditingPlayer(null); setSaveError(null); }}
            onSave={handleEditSave}
            error={saveError}
          />
        )}
      </main>
    </div>
  );
}

export default StatsPage;
