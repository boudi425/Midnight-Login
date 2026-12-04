async function testChessComApi() {
    const username = "Bloom567";
    const response = await fetch(`https://api.chess.com/pub/player/${username}/stats`);
    if (!response.ok) {
        console.log("Invalid chess.com username");
        return;
    }
    const JSONData = await response.json();
    console.log(`Chess.com API response for ${username}:`, JSONData);
    const rapid = JSONData.chess_rapid?.best?.rating || 400;
    const blitz = JSONData.chess_blitz?.best?.rating || 400;
    const bullet = JSONData.chess_bullet?.best?.rating || 400;
    console.log(`Chess.com Ratings for ${username}: Rapid: ${rapid}, Blitz: ${blitz}, Bullet: ${bullet}`);
}

testChessComApi();