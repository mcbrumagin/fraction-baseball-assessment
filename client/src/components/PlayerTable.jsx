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
      <table role="grid">
        <thead>
          <tr>
            <th style={{ width: '50px' }}></th>
            <th>Name</th>
            <th>Pos</th>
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
            <th>AVG</th>
            <th>RBI</th>
            <th>OPS</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {players.map(player => (
            <tr 
              key={player.id}
              onClick={() => onPlayerClick(player)}
            >
              <td>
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
              <td>
                <button 
                  className="outline secondary"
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
