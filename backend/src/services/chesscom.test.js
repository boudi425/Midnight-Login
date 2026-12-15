import test from "node:test";
import assert from "node:assert/strict";
import { parseChessComTournamentInput, formatChessComTimeControl, mapPubApiStatus } from "./chesscom.js";

test("parseChessComTournamentInput accepts bare slug", () => {
  const parsed = parseChessComTournamentInput("midnight-blitz-arena-12345");
  assert.deepEqual(parsed, {
    slug: "midnight-blitz-arena-12345",
    webUrl: "https://www.chess.com/tournament/live/midnight-blitz-arena-12345",
  });
});

test("parseChessComTournamentInput accepts live URL and strips query/hash", () => {
  const parsed = parseChessComTournamentInput("https://www.chess.com/tournament/live/midnight-blitz-arena-12345?ref=club#tab");
  assert.equal(parsed.slug, "midnight-blitz-arena-12345");
  assert.equal(parsed.webUrl, "https://www.chess.com/tournament/live/midnight-blitz-arena-12345");
});

test("parseChessComTournamentInput accepts non-live tournament URL", () => {
  const parsed = parseChessComTournamentInput("https://www.chess.com/tournament/midnight-daily-123456");
  assert.equal(parsed.slug, "midnight-daily-123456");
  assert.equal(parsed.webUrl, "https://www.chess.com/tournament/midnight-daily-123456");
});

test("parseChessComTournamentInput rejects invalid input", () => {
  const parsed = parseChessComTournamentInput("https://example.com/not-a-tournament");
  assert.equal(typeof parsed.error, "string");
});

test("formatChessComTimeControl formats common controls", () => {
  assert.equal(formatChessComTimeControl("300+0"), "5+0");
  assert.equal(formatChessComTimeControl("180+2"), "3+2");
  assert.equal(formatChessComTimeControl("600"), "10 min");
});

test("mapPubApiStatus maps Chess.com statuses", () => {
  assert.equal(mapPubApiStatus("registration"), "upcoming");
  assert.equal(mapPubApiStatus("in_progress"), "in_progress");
  assert.equal(mapPubApiStatus("finished"), "finished");
});
