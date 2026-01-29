function PlayerTable({ players, sort, onSort, onPlayerClick, onEditClick }) {
  const getSortIndicator = (field) => {
    if (sort.field !== field) return '';
    return sort.order === 'desc' ? ' ↓' : ' ↑';
  };

  const getColumnClass = (field) => {
    const classes = ['sortable'];
    if (sort.field === field) classes.push('sorted');
    return classes.join(' ');
  };

  // Generate initials for fallback avatar
  const getInitials = (name) => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return parts[0][0] + parts[1][0];
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <figure>
      <table role="grid" className="players-table">
        <thead>
          <tr>
            <th className="avatar-cell"></th>
            <th 
              className={getColumnClass('player_name')}
              onClick={() => onSort('player_name')}
            >
              Name{getSortIndicator('player_name')}
            </th>
            <th 
              className={getColumnClass('position')}
              onClick={() => onSort('position')}
            >
              Pos{getSortIndicator('position')}
            </th>
            <th 
              className={getColumnClass('hits')}
              onClick={() => onSort('hits')}
            >
              Hits{getSortIndicator('hits')}
            </th>
            <th 
              className={getColumnClass('home_runs')}
              onClick={() => onSort('home_runs')}
            >
              HR{getSortIndicator('home_runs')}
            </th>
            <th 
              className={getColumnClass('avg')}
              onClick={() => onSort('avg')}
            >
              AVG{getSortIndicator('avg')}
            </th>
            <th 
              className={getColumnClass('rbi')}
              onClick={() => onSort('rbi')}
            >
              RBI{getSortIndicator('rbi')}
            </th>
            <th 
              className={getColumnClass('ops')}
              onClick={() => onSort('ops')}
            >
              OPS{getSortIndicator('ops')}
            </th>
            <th 
              className={getColumnClass('hits_per_game')}
              onClick={() => onSort('hits_per_game')}
            >
              H/G{getSortIndicator('hits_per_game')}
            </th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {players.map(player => (
            <tr 
              key={player.id}
              onClick={() => onPlayerClick(player)}
            >
              <td className="avatar-cell">
                {player.thumbnail_url ? (
                  <img 
                    src={player.thumbnail_url} 
                    alt={player.player_name}
                    className="player-thumbnail"
                  />
                ) : (
                  <div className="player-avatar">
                    {getInitials(player.player_name)}
                  </div>
                )}
              </td>
              <td><strong>{player.player_name}</strong></td>
              <td>{player.position}</td>
              <td>{player.hits?.toLocaleString()}</td>
              <td>{player.home_runs?.toLocaleString()}</td>
              <td>{Number(player.avg)?.toFixed(3)}</td>
              <td>{player.rbi?.toLocaleString()}</td>
              <td>{Number(player.ops)?.toFixed(3)}</td>
              <td>{player.games > 0 ? (player.hits / player.games).toFixed(3) : '0.000'}</td>
              <td>
                <button 
                  className="outline"
                  onClick={(e) => onEditClick(player, e)}
                  style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}
                >
                  Edit
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export default PlayerTable;
