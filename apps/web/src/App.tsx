import { useEffect, useState } from 'react';

type HealthResponse = {
  status: string;
  service: string;
};

function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function checkApi() {
      try {
        const response = await fetch('/api/health', {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Falha ao consultar a API');
        }

        const data: HealthResponse = await response.json();
        setHealth(data);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error ? err.message : 'Erro desconhecido',
        );
      }
    }

    void checkApi();

    return () => controller.abort();
  }, []);

  return (
    <main>
      <h1>CommonRoom</h1>
      <p>Nosso primeiro frontend conectado ao backend!</p>

      {error && <p>Erro: {error}</p>}

      {!health && !error && <p>Conectando à API...</p>}

      {health && (
        <div>
          <p>Status da API: {health.status}</p>
          <p>Serviço: {health.service}</p>
        </div>
      )}
    </main>
  );
}

export default App;