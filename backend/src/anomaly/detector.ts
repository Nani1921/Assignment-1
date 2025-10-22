import Pino from 'pino';
import { SeriesPoint } from '../storage/store';

export type Anomaly = {
  t: number;
  metric: 'latency' | 'errorRate' | 'requestRate';
  score: number;
  message: string;
};

export class SimpleAnomalyDetector {
  private logger = Pino({ name: 'anomaly' });

  // Z-score based anomaly detection over sliding window
  detect(series: SeriesPoint[]): Anomaly[] {
    const anomalies: Anomaly[] = [];
    if (series.length < 10) return anomalies;
    const values = series.map(s => ({
      latency: s.p95Latency,
      errorRate: s.req ? s.err / s.req : 0,
      requestRate: s.req,
      t: s.t,
    }));

    const check = (key: 'latency'|'errorRate'|'requestRate', higherIsWorse: boolean) => {
      const xs = values.map(v => v[key]);
      const mean = xs.reduce((a,b)=>a+b,0)/xs.length;
      const std = Math.sqrt(xs.reduce((a,b)=>a + (b-mean)*(b-mean), 0) / xs.length) || 1;
      for (const v of values) {
        const z = (v[key] - mean) / std;
        const score = higherIsWorse ? z : -z;
        if (score > 3) {
          anomalies.push({ t: v.t, metric: key, score, message: `${key} anomaly z=${score.toFixed(2)}` });
        }
      }
    };

    check('latency', true);
    check('errorRate', true);
    check('requestRate', false); // sudden drop in traffic

    return anomalies;
  }
}
