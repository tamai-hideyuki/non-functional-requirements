// NFR: 可観測性 — 自前実装のPrometheusメトリクスコレクター
// 本番環境ではprom-clientの使用を検討

const counters = new Map<string, number>();
const histogramBuckets = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10];
const histogramData = new Map<string, number[]>();

/** テスト用: 全メトリクスをリセットする */
export function resetMetrics(): void {
  counters.clear();
  histogramData.clear();
}

export function incrementCounter(name: string, amount = 1): void {
  counters.set(name, (counters.get(name) ?? 0) + amount);
}

export function observeHistogram(name: string, value: number): void {
  const data = histogramData.get(name) ?? [];
  data.push(value);
  histogramData.set(name, data);
}

export function serialize(): string {
  const lines: string[] = [];

  // カウンター
  for (const [name, value] of counters) {
    lines.push(`# TYPE ${name} counter`);
    lines.push(`${name} ${value}`);
  }

  // ヒストグラム
  for (const [name, observations] of histogramData) {
    lines.push(`# TYPE ${name} histogram`);
    const sorted = [...observations].sort((a, b) => a - b);
    let cumulative = 0;
    for (const bucket of histogramBuckets) {
      while (cumulative < sorted.length && sorted[cumulative] <= bucket) {
        cumulative++;
      }
      lines.push(`${name}_bucket{le="${bucket}"} ${cumulative}`);
    }
    lines.push(`${name}_bucket{le="+Inf"} ${sorted.length}`);
    lines.push(
      `${name}_sum ${observations.reduce((a, b) => a + b, 0)}`
    );
    lines.push(`${name}_count ${observations.length}`);
  }

  // プロセスメトリクス
  const mem = process.memoryUsage();
  lines.push("# TYPE process_uptime_seconds gauge");
  lines.push(`process_uptime_seconds ${Math.floor(process.uptime())}`);
  lines.push("# TYPE nodejs_heap_used_bytes gauge");
  lines.push(`nodejs_heap_used_bytes ${mem.heapUsed}`);
  lines.push("# TYPE nodejs_heap_total_bytes gauge");
  lines.push(`nodejs_heap_total_bytes ${mem.heapTotal}`);

  return lines.join("\n") + "\n";
}
