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

  return (
    <figure>
      <table role="grid">
        <thead>
          <tr>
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
