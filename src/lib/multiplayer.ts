export function mapRoomRow(row: Record<string, unknown>) {
  const participants = Array.isArray(row.race_participants) ? row.race_participants : [];
  return {
    id: String(row.id),
    code: String(row.code),
    hostId: String(row.host_id),
    name: String(row.name),
    passageId: String(row.passage_id),
    passageText: String(row.passage_text),
    difficulty: String(row.difficulty),
    maxPlayers: Number(row.max_players),
    isPrivate: Boolean(row.is_private),
    status: String(row.status),
    countdownStartsAt: row.countdown_starts_at ? String(row.countdown_starts_at) : null,
    startedAt: row.started_at ? String(row.started_at) : null,
    finishedAt: row.finished_at ? String(row.finished_at) : null,
    createdAt: String(row.created_at),
    participants: participants.map((p: Record<string, unknown>) => ({
      roomId: String(p.room_id),
      userId: String(p.user_id),
      displayName: String(p.display_name),
      avatarColor: String(p.avatar_color ?? '#8b5cf6'),
      isReady: Boolean(p.is_ready),
      progress: Number(p.progress ?? 0),
      netWpm: Number(p.net_wpm ?? 0),
      accuracy: Number(p.accuracy ?? 100),
      charsTyped: Number(p.chars_typed ?? 0),
      finishedAt: p.finished_at ? String(p.finished_at) : null,
      placement: p.placement != null ? Number(p.placement) : null,
    })),
  };
}
