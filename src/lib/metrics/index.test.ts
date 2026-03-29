import { describe, it, expect, beforeEach } from "vitest";
import {
  incrementCounter,
  observeHistogram,
  serialize,
  resetMetrics,
} from "./index.js";

describe("metrics", () => {
  beforeEach(() => {
    resetMetrics();
  });

  it("カウンターをインクリメントする", () => {
    incrementCounter("test_counter");
    incrementCounter("test_counter");
    incrementCounter("test_counter", 3);

    const output = serialize();
    expect(output).toContain("# TYPE test_counter counter");
    expect(output).toContain("test_counter 5");
  });

  it("複数のカウンターを独立して管理する", () => {
    incrementCounter("counter_a");
    incrementCounter("counter_b", 10);

    const output = serialize();
    expect(output).toContain("counter_a 1");
    expect(output).toContain("counter_b 10");
  });

  it("ヒストグラムの値を観測しバケットを作成する", () => {
    observeHistogram("test_histogram", 0.003);
    observeHistogram("test_histogram", 0.05);
    observeHistogram("test_histogram", 1.5);

    const output = serialize();
    expect(output).toContain("# TYPE test_histogram histogram");
    // 0.003 fits in 0.005 bucket
    expect(output).toContain('test_histogram_bucket{le="0.005"} 1');
    // 0.003 + 0.05 fit in 0.05 bucket
    expect(output).toContain('test_histogram_bucket{le="0.05"} 2');
    // all 3 fit in +Inf
    expect(output).toContain('test_histogram_bucket{le="+Inf"} 3');
    expect(output).toContain("test_histogram_count 3");
  });

  it("ヒストグラムの合計値を計算する", () => {
    observeHistogram("sum_test", 1.0);
    observeHistogram("sum_test", 2.0);
    observeHistogram("sum_test", 3.0);

    const output = serialize();
    expect(output).toContain("sum_test_sum 6");
  });

  it("プロセスメトリクスを含む", () => {
    const output = serialize();
    expect(output).toContain("# TYPE process_uptime_seconds gauge");
    expect(output).toContain("process_uptime_seconds");
    expect(output).toContain("# TYPE nodejs_heap_used_bytes gauge");
    expect(output).toContain("# TYPE nodejs_heap_total_bytes gauge");
  });

  it("末尾が改行で終わる", () => {
    const output = serialize();
    expect(output.endsWith("\n")).toBe(true);
  });
});
