import { query } from '../db/pool.js';

const WIKIMEDIA_API = 'https://commons.wikimedia.org/w/api.php';

/**
 * Search Wikimedia Commons for player images
 */
const searchPlayerImage = async (playerName) => {
  const searchQuery = `${playerName} baseball player`;
  
  const searchUrl = new URL(WIKIMEDIA_API);
  searchUrl.searchParams.set('action', 'query');
  searchUrl.searchParams.set('list', 'search');
  searchUrl.searchParams.set('srsearch', searchQuery);
  searchUrl.searchParams.set('srnamespace', '6'); // File namespace
  searchUrl.searchParams.set('format', 'json');
  searchUrl.searchParams.set('srlimit', '5');
  
  const response = await fetch(searchUrl.toString());
  if (!response.ok) {
    throw new Error(`Wikimedia search failed: ${response.status}`);
  }
  
  const data = await response.json();
  return data.query?.search || [];
};

/**
 * Get image info (URLs, license, attribution) from Wikimedia
 */
const getImageInfo = async (fileTitle) => {
  const infoUrl = new URL(WIKIMEDIA_API);
  infoUrl.searchParams.set('action', 'query');
  infoUrl.searchParams.set('titles', fileTitle);
  infoUrl.searchParams.set('prop', 'imageinfo');
  infoUrl.searchParams.set('iiprop', 'url|extmetadata');
  infoUrl.searchParams.set('iiurlwidth', '100'); // Thumbnail
  infoUrl.searchParams.set('format', 'json');
  
  const response = await fetch(infoUrl.toString());
  if (!response.ok) {
    throw new Error(`Wikimedia imageinfo failed: ${response.status}`);
  }
  
  const data = await response.json();
  const pages = data.query?.pages || {};
  const page = Object.values(pages)[0];
  
  if (!page || page.missing || !page.imageinfo) {
    return null;
  }
  
  const info = page.imageinfo[0];
  const meta = info.extmetadata || {};
  
  return {
    thumbnailUrl: info.thumburl,
    fullUrl: info.url,
    sourcePage: info.descriptionurl,
    license: meta.LicenseShortName?.value || meta.License?.value || 'Unknown',
    attribution: meta.Artist?.value?.replace(/<[^>]*>/g, '') || 'Unknown', // Strip HTML
  };
};

/**
 * Fetch and store image for a single player
 */
export const fetchPlayerImage = async (playerName) => {
  try {
    // Check if we already have an image
    const existing = await query(
      'SELECT * FROM player_images WHERE player_name = $1',
      [playerName]
    );
    
    if (existing.rows.length > 0) {
      return existing.rows[0];
    }
    
    // Search for images
    const searchResults = await searchPlayerImage(playerName);
    
    if (searchResults.length === 0) {
      console.log(`No images found for ${playerName}`);
      return null;
    }
    
    // Try each result until we get valid image info
    for (const result of searchResults) {
      const imageInfo = await getImageInfo(result.title);
      
      if (imageInfo && imageInfo.thumbnailUrl) {
        // Store in database
        await query(
          `INSERT INTO player_images 
           (player_name, thumbnail_url, full_url, attribution, license, source_page)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (player_name) DO UPDATE SET
           thumbnail_url = $2, full_url = $3, attribution = $4, license = $5, source_page = $6, fetched_at = NOW()`,
          [
            playerName,
            imageInfo.thumbnailUrl,
            imageInfo.fullUrl,
            imageInfo.attribution,
            imageInfo.license,
            imageInfo.sourcePage
          ]
        );
        
        console.log(`Stored image for ${playerName}: ${imageInfo.license}`);
        return imageInfo;
      }
    }
    
    console.log(`No valid images found for ${playerName}`);
    return null;
  } catch (error) {
    console.error(`Error fetching image for ${playerName}:`, error.message);
    return null;
  }
};

/**
 * Background job to fetch images for all players without images
 * Runs with delays to avoid hammering the Wikimedia API
 */
export const seedPlayerImages = async () => {
  console.log('Starting player image seeding...');
  
  // Get players without images
  const result = await query(`
    SELECT p.player_name 
    FROM players p
    LEFT JOIN player_images pi ON p.player_name = pi.player_name
    WHERE pi.id IS NULL
    LIMIT 50
  `);
  
  if (result.rows.length === 0) {
    console.log('All players have images (or attempts made)');
    return;
  }
  
  console.log(`Fetching images for ${result.rows.length} players...`);
  
  for (const row of result.rows) {
    await fetchPlayerImage(row.player_name);
    // Rate limit: wait 500ms between requests
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  console.log('Player image seeding batch complete');
};

/**
 * Get image for a player (from cache)
 */
export const getPlayerImage = async (playerName) => {
  const result = await query(
    'SELECT * FROM player_images WHERE player_name = $1',
    [playerName]
  );
  
  return result.rows[0] || null;
};
