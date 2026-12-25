import { useState } from 'react';

type Instance = {
  message: string;
  instance: string;
  pod: string;
  timestamp: string;
};

export default function App() {
  const [result, setResult] = useState<Instance | null>(null);
  const [history, setHistory] = useState<Instance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function sendRequest() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/instance', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data: Instance = await response.json();
      setResult(data);
      setHistory((old) => [data, ...old].slice(0, 12));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="shell">
      <header>
        <span className="eyebrow">DEVOPS LAB · KUBERNETES · GITOPS</span>
        <h1>NGINX Reverse Proxy <em>&</em> Load Balancing</h1>
        <p className="intro">
          Send requests through the NGINX Gateway and see which Kubernetes
          backend Pod responds.
        </p>
      </header>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">LIVE REQUEST TEST</span>
            <h2>Backend instance</h2>
          </div>
          <span className="status"><i /> Ready to test</span>
        </div>
        <button onClick={sendRequest} disabled={loading}>
          {loading ? 'Sending request…' : 'Send request through NGINX'}
        </button>
        {error && <p className="error">{error}</p>}
        {result && (
          <div className="result">
            <div><span>INSTANCE</span><strong>{result.instance}</strong></div>
            <div><span>POD HOSTNAME</span><strong>{result.pod}</strong></div>
            <div><span>RESPONSE TIME</span><strong>{new Date(result.timestamp).toLocaleTimeString()}</strong></div>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">REQUEST HISTORY</span>
            <h2>Which Pod handled each request?</h2>
          </div>
          <span className="count">{history.length} / 12</span>
        </div>
        {history.length === 0 ? (
          <p className="muted">Send a request to start collecting responses.</p>
        ) : (
          <ol className="history">
            {history.map((item, index) => (
              <li key={`${item.timestamp}-${index}`}>
                <span className="number">{history.length - index}</span>
                <strong>{item.instance}</strong>
                <code>{item.pod}</code>
                <time>{new Date(item.timestamp).toLocaleTimeString()}</time>
              </li>
            ))}
          </ol>
        )}
      </section>

      <footer>
        <span>Browser → NGINX Gateway Fabric → HTTPRoute → backend-service → backend Pods</span>
        <span>Local learning project · No cloud required</span>
      </footer>
    </main>
  );
}
