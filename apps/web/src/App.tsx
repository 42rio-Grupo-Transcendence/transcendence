import { useEffect, useState } from 'react';
import { authApi, type AuthUser } from './lib/auth-api';
import './App.css';

type Screen = 'landing' | 'login' | 'register';

function BookIcon() {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 8C12 5 7 5 3 7v18c4-2 9-2 13 1" />
      <path d="M16 8c4-3 9-3 13-1v18c-4-2-9-2-13 1" />
      <path d="M16 8v18" />
      <path d="M7 11c2-.5 4-.4 6 .6" />
      <path d="M19 11c2-1 4-1.1 6-.6" />
    </svg>
  );
}

function App() {
  const [screen, setScreen] = useState<Screen>('landing');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const currentUser = await authApi.me();

        if (active) {
          setUser(currentUser);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void checkSession();

    return () => {
      active = false;
    };
  }, []);

  function changeScreen(next: Screen) {
    setScreen(next);
    setError('');
    setSuccess('');
    setPassword('');
  }

  async function handleLogin(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const result = await authApi.login({
        email,
        password,
      });

      setUser(result.user);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await authApi.register({
        username,
        email,
        password,
      });

      setPassword('');
      setScreen('login');
      setSuccess('Conta criada com sucesso! Agora você pode entrar.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Não foi possível criar a conta.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    setError('');
    setSubmitting(true);

    try {
      await authApi.logout();

      setUser(null);
      setEmail('');
      setPassword('');
      setUsername('');
      setScreen('landing');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível sair.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="brand">
          <span className="brand-icon">
            <BookIcon />
          </span>
          CommonRoom
        </div>

        <div className="hero-content">
          <p className="eyebrow">Seu universo de histórias</p>

          <h1>
            Histórias são melhores em <span>boa companhia.</span>
          </h1>

          <p className="hero-description">
            Um clube social para quem ama livros, filmes, séries e animes.
            Descubra novas histórias e encontre pessoas que compartilham suas
            paixões.
          </p>
        </div>

        <p className="hero-footer">Descubra. Compartilhe. Conecte-se.</p>
      </section>

      <section className="auth-side">
        <div className="auth-card">
          {loading ? (
            <>
              <p className="eyebrow">CommonRoom</p>
              <h2>Preparando sua experiência...</h2>
              <p className="auth-subtitle">Verificando sua sessão.</p>
            </>
          ) : user ? (
            <>
              <p className="eyebrow">Bem-vindo ao CommonRoom</p>

              <h2>Olá, {user.username}!</h2>

              <p className="auth-subtitle">
                Sua próxima história começa aqui. Você está autenticado e pronto
                para explorar a comunidade.
              </p>

              <div className="profile-detail">
                <strong>Sua conta</strong>
                {user.email}
              </div>

              {error && (
                <p className="auth-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void handleLogout()}
                disabled={submitting}
              >
                {submitting ? 'Saindo...' : 'Sair da conta'}
              </button>
            </>
          ) : screen === 'landing' ? (
            <>
              <p className="eyebrow">Bem-vindo ao CommonRoom</p>

              <h2>Encontre sua próxima comunidade.</h2>

              <p className="auth-subtitle">
                Compartilhe suas histórias favoritas, participe de discussões e
                faça parte de clubes com pessoas que gostam das mesmas coisas
                que você.
              </p>

              <div className="auth-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => changeScreen('register')}
                >
                  Criar conta
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => changeScreen('login')}
                >
                  Entrar
                </button>
              </div>

              <div className="auth-divider">Um lugar para pertencer</div>

              <p className="auth-subtitle">
                Livros, filmes, séries e animes. Todas as suas paixões em um só
                lugar.
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                className="text-button auth-back"
                onClick={() => changeScreen('landing')}
              >
                ← Voltar
              </button>

              <p className="eyebrow">
                {screen === 'login'
                  ? 'Que bom ter você de volta'
                  : 'Comece sua jornada'}
              </p>

              <h2>
                {screen === 'login' ? 'Entre na sua conta.' : 'Crie sua conta.'}
              </h2>

              <p className="auth-subtitle">
                {screen === 'login'
                  ? 'Entre para continuar compartilhando suas histórias.'
                  : 'Junte-se a pessoas que compartilham suas paixões.'}
              </p>

              {success && (
                <p className="auth-success" role="status">
                  {success}
                </p>
              )}

              <form
                className="auth-form"
                onSubmit={(event) =>
                  void (screen === 'login'
                    ? handleLogin(event)
                    : handleRegister(event))
                }
              >
                {screen === 'register' && (
                  <div className="field">
                    <label htmlFor="username">Nome de usuário</label>

                    <input
                      id="username"
                      type="text"
                      placeholder="Como quer ser chamado?"
                      autoComplete="username"
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="field">
                  <label htmlFor="email">Email</label>

                  <input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="password">Senha</label>

                  <input
                    id="password"
                    type="password"
                    placeholder="Digite sua senha"
                    autoComplete={
                      screen === 'register'
                        ? 'new-password'
                        : 'current-password'
                    }
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                </div>

                {error && (
                  <p className="auth-error" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting
                    ? 'Aguarde...'
                    : screen === 'login'
                      ? 'Entrar'
                      : 'Criar minha conta'}
                </button>
              </form>

              <p className="auth-switch">
                {screen === 'login'
                  ? 'Ainda não tem uma conta? '
                  : 'Já tem uma conta? '}

                <button
                  type="button"
                  className="text-button"
                  onClick={() =>
                    changeScreen(screen === 'login' ? 'register' : 'login')
                  }
                >
                  {screen === 'login' ? 'Cadastre-se' : 'Entrar'}
                </button>
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

export default App;
