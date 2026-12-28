export interface SpatialItem {
  x: number;
  y: number;
}

/**
 * Reusable zero-allocation spatial hash grid for fast neighborhood queries
 * (enemy separation, AoE checks, projectile hits). Scales cleanly to 300+ units.
 */
export class SpatialGrid<T extends SpatialItem> {
  private readonly cols: number;
  private readonly rows: number;
  private readonly buckets: T[][];

  constructor(
    width: number,
    height: number,
    private readonly cellSize = 96
  ) {
    this.cols = Math.max(1, Math.ceil(width / cellSize));
    this.rows = Math.max(1, Math.ceil(height / cellSize));
    this.buckets = Array.from({ length: this.cols * this.rows }, () => []);
  }

  public clear(): void {
    for (let i = 0; i < this.buckets.length; i++) {
      this.buckets[i].length = 0;
    }
  }

  public rebuild(items: readonly T[]): void {
    this.clear();
    for (let i = 0; i < items.length; i++) {
      this.insert(items[i]);
    }
  }

  public insert(item: T): void {
    const cx = Math.max(0, Math.min(this.cols - 1, Math.floor(item.x / this.cellSize)));
    const cy = Math.max(0, Math.min(this.rows - 1, Math.floor(item.y / this.cellSize)));
    this.buckets[cy * this.cols + cx].push(item);
  }

  /** Visits every item in cells overlapping the circle (x, y, radius). */
  public forEachNearby(
    x: number,
    y: number,
    radius: number,
    visit: (item: T) => void
  ): void {
    const minX = Math.max(0, Math.floor((x - radius) / this.cellSize));
    const maxX = Math.min(this.cols - 1, Math.floor((x + radius) / this.cellSize));
    const minY = Math.max(0, Math.floor((y - radius) / this.cellSize));
    const maxY = Math.min(this.rows - 1, Math.floor((y + radius) / this.cellSize));

    for (let cy = minY; cy <= maxY; cy++) {
      const rowOffset = cy * this.cols;
      for (let cx = minX; cx <= maxX; cx++) {
        const bucket = this.buckets[rowOffset + cx];
        for (let i = 0; i < bucket.length; i++) {
          visit(bucket[i]);
        }
      }
    }
  }
}
