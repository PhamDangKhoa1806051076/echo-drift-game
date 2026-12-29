import { useEffect, useState } from 'react';
import { DUNGEON_MAPS, DUNGEON_MAP_BY_ID } from '../game/constants';
import type { LeaderboardEntry } from '../game/cloud';
import { listRuns } from '../game/database';
import type { RunRecord } from '../game/database';
import { HERO_CLASSES, HERO_CLASS_MAP } from '../game/meta';
import { getDailySeed } from '../game/rng';
import type { DungeonMapId, GameSnapshot, HeroClassId } from '../game/types';
import { formatTime } from './format';
import { HeroPortrait } from './HeroPortrait';

const ROWS = 10;

const ORDERS = [
  {
    label: 'Điểm cao nhất',
    compare: (a: RunRecord, b: RunRecord) => b.score - a.score,
  },
  {
    label: 'Gần đây',
    compare: (a: RunRecord, b: RunRecord) => b.id - a.id,
  },
];

function formatDate(msOrIso: number | string): string {
  return new Date(msOrIso).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface RecordsScreenProps {
  snapshot: GameSnapshot;
  onBack: () => void;
}

export function RecordsScreen({ snapshot, onBack }: RecordsScreenProps) {
  const [tab, setTab] = useState<'local' | 'global' | 'daily'>('local');
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [status, setStatus] = useState('Đang đọc dữ liệu…');
  const [order, setOrder] = useState(ORDERS[0]);
  const todaySeed = getDailySeed();

  const [mapFilter, setMapFilter] = useState<DungeonMapId | 'all'>('all');
  const [heroFilter, setHeroFilter] = useState<HeroClassId | 'all'>('all');
  const [board, setBoard] = useState<LeaderboardEntry[]>([]);
  const [boardStatus, setBoardStatus] = useState('');
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    listRuns().then(
      (stored) => {
        setRuns(stored);
        setStatus('Chưa có trận nào được ghi lại. Chơi xong một trận là có ngay.');
      },
      () => setStatus('Trình duyệt này không cho lưu lịch sử trận.')
    );
  }, []);

  useEffect(() => {
    if (tab !== 'global' && tab !== 'daily') return;
    let cancelled = false;
    setLoadingBoard(true);
    setBoardStatus('');
    void import('../game/cloud').then(async (cloud) => {
      if (cancelled) return;
      setCurrentUserId(cloud.getActiveCloudUser()?.id ?? null);
      if (tab === 'daily') {
        const { entries, migrationPending, error } =
          await cloud.fetchDailyLeaderboard({
            seed: todaySeed,
            mapId: mapFilter,
            heroId: heroFilter,
            limit: 30,
          });
        if (cancelled) return;
        setLoadingBoard(false);
        if (migrationPending) {
          setBoard([]);
          setBoardStatus(
            'Bảng xếp hạng Ngày cần chạy migration SQL mới trên Supabase (supabase/migrations/20261229_add_daily_seed_leaderboard.sql).'
          );
          return;
        }
        if (error) {
          setBoard([]);
          setBoardStatus(`Không tải được bảng xếp hạng Ngày: ${error}`);
          return;
        }
        setBoard(entries);
        if (entries.length === 0) {
          setBoardStatus(
            `Chưa có kỷ lục Thử Thách Ngày (${todaySeed}) nào. Hãy vào trận đầu tiên!`
          );
        }
        return;
      }

      const { entries, error } = await cloud.fetchLeaderboard({
        mapId: mapFilter,
        heroId: heroFilter,
        limit: 30,
      });
      if (cancelled) return;
      setLoadingBoard(false);
      if (error) {
        setBoard([]);
        setBoardStatus(`Không tải được bảng xếp hạng: ${error}`);
        return;
      }
      setBoard(entries);
      if (entries.length === 0) {
        setBoardStatus('Chưa có kỷ lục online nào cho bộ lọc này. Hãy là người đầu tiên!');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [tab, mapFilter, heroFilter, todaySeed]);

  const totals: Array<[string, string]> = [
    ['Kỷ lục điểm', snapshot.highScore.toLocaleString()],
    ['Trụ lâu nhất', formatTime(snapshot.bestTime)],
    ['Chiến thắng', snapshot.wins.toLocaleString()],
    ['Lượt xuất trận', snapshot.totalRuns.toLocaleString()],
  ];
  const rows = [...runs].sort(order.compare).slice(0, ROWS);

  return (
    <div className="open-screen open-screen--page">
      <header className="page-header">
        <button className="back-link" onClick={onBack}>
          ← Quay lại
        </button>
        <div className="page-header-center">
          <div className="page-eyebrow">NHẬT KÝ CHIẾN ĐẤU</div>
          <h2 className="page-title">Thành Tích</h2>
        </div>
        <div className="segmented records-tabs" role="tablist">
          <button
            aria-pressed={tab === 'local'}
            onClick={() => setTab('local')}
          >
            Cá nhân
          </button>
          <button
            aria-pressed={tab === 'global'}
            onClick={() => setTab('global')}
          >
            Xếp hạng
          </button>
          <button
            aria-pressed={tab === 'daily'}
            onClick={() => setTab('daily')}
          >
            Ngày ({todaySeed})
          </button>
        </div>
      </header>

      <div className="records-page">
        {tab === 'local' ? (
          <>
            <div className="records-totals">
              {totals.map(([label, value]) => (
                <div key={label} className="end-stat-open">
                  <span>{label}</span>
                  <strong className="mono">{value}</strong>
                </div>
              ))}
            </div>

            <div className="records-columns">
              <section>
                <h3 className="records-heading">Theo nhân vật</h3>
                {HERO_CLASSES.map((hero) => {
                  const own = runs.filter((r) => r.heroId === hero.id);
                  const wins = own.filter((r) => r.won).length;
                  const best = own.reduce((max, r) => Math.max(max, r.score), 0);
                  return (
                    <div key={hero.id} className="records-hero">
                      <HeroPortrait id={hero.id} size={44} />
                      <div>
                        <strong>{hero.name}</strong>
                        <span>
                          {own.length} trận · {wins} thắng
                        </span>
                      </div>
                      <b className="mono" style={{ color: hero.accent }}>
                        {best > 0 ? best.toLocaleString() : '–'}
                      </b>
                    </div>
                  );
                })}
              </section>

              <section>
                <div className="records-heading">
                  <h3>Các trận đã chơi</h3>
                  <div className="segmented">
                    {ORDERS.map((o) => (
                      <button
                        key={o.label}
                        aria-pressed={o === order}
                        onClick={() => setOrder(o)}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>

                {rows.length === 0 ? (
                  <p className="records-empty">{status}</p>
                ) : (
                  <table className="records-table">
                    <thead>
                      <tr>
                        <th>Nhân vật</th>
                        <th>Hầm ngục</th>
                        <th>Kết quả</th>
                        <th>Điểm</th>
                        <th>Thời gian</th>
                        <th>Hạ</th>
                        <th>Cấp</th>
                        <th>Lúc</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((run) => (
                        <tr key={run.id}>
                          <td style={{ color: HERO_CLASS_MAP[run.heroId].accent }}>
                            {HERO_CLASS_MAP[run.heroId].name}
                          </td>
                          <td>{DUNGEON_MAP_BY_ID[run.mapId].name}</td>
                          <td className={run.won ? 'records-won' : undefined}>
                            {run.won ? 'Thắng' : 'Thua'}
                          </td>
                          <td className="mono records-score">
                            {run.score.toLocaleString()}
                          </td>
                          <td className="mono">{formatTime(run.time)}</td>
                          <td className="mono">{run.kills}</td>
                          <td className="mono">{run.level}</td>
                          <td className="mono">{formatDate(run.id)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
            </div>
          </>
        ) : (
          <section>
            <div className="board-filters">
              <div className="segmented" aria-label="Lọc hầm ngục">
                <button
                  aria-pressed={mapFilter === 'all'}
                  onClick={() => setMapFilter('all')}
                >
                  Tất cả map
                </button>
                {DUNGEON_MAPS.map((m) => (
                  <button
                    key={m.id}
                    aria-pressed={mapFilter === m.id}
                    onClick={() => setMapFilter(m.id)}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
              <select
                className="board-select"
                aria-label="Lọc nhân vật"
                value={heroFilter}
                onChange={(e) => setHeroFilter(e.target.value as HeroClassId | 'all')}
              >
                <option value="all">Tất cả nhân vật</option>
                {HERO_CLASSES.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            {loadingBoard ? (
              <p className="records-empty">Đang tải bảng xếp hạng…</p>
            ) : board.length === 0 ? (
              <p className="records-empty">{boardStatus}</p>
            ) : (
              <table className="records-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Người chơi</th>
                    <th>Nhân vật</th>
                    <th>Hầm ngục</th>
                    <th>Kết quả</th>
                    <th>Điểm</th>
                    <th>Thời gian</th>
                    <th>Hạ</th>
                    <th>Lúc</th>
                  </tr>
                </thead>
                <tbody>
                  {board.map((row, idx) => {
                    const isSelf = currentUserId !== null && row.user_id === currentUserId;
                    return (
                      <tr
                        key={`${row.user_id}-${row.run_id}`}
                        className={isSelf ? 'records-row--self' : undefined}
                      >
                        <td className="mono records-rank">
                          {idx === 0 ? '①' : idx === 1 ? '②' : idx === 2 ? '③' : idx + 1}
                        </td>
                        <td className="records-player">
                          {row.player_name}
                          {isSelf && <small> (bạn)</small>}
                        </td>
                        <td style={{ color: HERO_CLASS_MAP[row.hero_id].accent }}>
                          {HERO_CLASS_MAP[row.hero_id].name}
                        </td>
                        <td>{DUNGEON_MAP_BY_ID[row.map_id].name}</td>
                        <td className={row.won ? 'records-won' : undefined}>
                          {row.won ? 'Thắng' : 'Thua'}
                        </td>
                        <td className="mono records-score">
                          {row.score.toLocaleString()}
                        </td>
                        <td className="mono">{formatTime(row.time_sec)}</td>
                        <td className="mono">{row.kills}</td>
                        <td className="mono">{formatDate(row.created_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
