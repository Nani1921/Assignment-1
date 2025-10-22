import { useEffect, useState } from 'react';
import { fetchSeries } from '../api';

type Anomaly = { t: number; metric: string; score: number; message: string };

type ForecastItem = { metric: string; current: number; predictedInMs?: number; threshold: number };

export default function Insights(props: { service?: string; endpoint?: string }) {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [forecast, setForecast] = useState<ForecastItem[]>([]);

  useEffect(() => {
    const base = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000';
    const qs = new URLSearchParams();
    if (props.service) qs.set('service', props.service);
    if (props.endpoint) qs.set('endpoint', props.endpoint);
    fetch(`${base}/api/anomaly?${qs.toString()}`).then(r => r.json()).then(d => setAnomalies(d.anomalies || [])).catch(()=>{});
    fetch(`${base}/api/forecast?${qs.toString()}`).then(r => r.json()).then(d => setForecast(d.items || [])).catch(()=>{});
  }, [props.service, props.endpoint]);

  return (
    <div style={{ display: 'flex', gap: 12 }}>
      <div style={{ flex: 1 }}>
        <h3>Anomalies</h3>
        {anomalies.length === 0 ? <div>No anomalies</div> : (
          <ul>
            {anomalies.map((a, i) => <li key={i}>[{new Date(a.t).toLocaleTimeString()}] {a.metric}: {a.message} (score {a.score.toFixed(2)})</li>)}
          </ul>
        )}
      </div>
      <div style={{ flex: 1 }}>
        <h3>Forecast</h3>
        {forecast.length === 0 ? <div>No forecast</div> : (
          <ul>
            {forecast.map((f, i) => (
              <li key={i}>
                {f.metric}: current {typeof f.current === 'number' ? f.current.toFixed ? f.current.toFixed(2) : f.current : f.current} | threshold {f.threshold} {f.predictedInMs ? `| crossing in ${Math.round(f.predictedInMs/1000)}s` : ''}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
