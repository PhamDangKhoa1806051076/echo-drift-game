import { useEffect, useState } from 'react';
import { DUNGEON_MAP_BY_ID } from '../game/constants';
import { listRuns } from '../game/database';
import type { RunRecord } from '../game/database';
import { HERO_CLASSES, HERO_CLASS_MAP } from '../game/meta';
import type { GameSnapshot } from '../game/types';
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

function formatDate(ms: number): string {
  return new Date(ms).toLocaleString('vi-VN', {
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
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [status, setStatus] = useState('Đang đọc dữ liệu…');
  const [order, setOrder] = useState(ORDERS[0]);

  useEffect(() => {
    listRuns().then(
      (stored) => {
        setRuns(stored);
        setStatus('Chưa có trận nào được ghi lại. Chơi xong một trận là có ngay.');
      },
      () => setStatus('Trình duyệt này không cho lưu lịch sử trận.')
    );
  }, []);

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
      </header>

      <div className="records-page">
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
      </div>
    </div>
  );
}
