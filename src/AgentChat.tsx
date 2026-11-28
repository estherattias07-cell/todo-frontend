import { useState } from 'react';
import type { FormEvent } from 'react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function AgentChat({ token }: { token: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const texte = question.trim();
    if (!texte || loading) return;

    const historique: Message[] = [
      ...messages,
      { role: 'user', content: texte },
    ];

    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        'http://localhost:8000/agent/chat',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            model: 'qwen3:0.6b',
            messages: historique,
            temperature: 0.2,
          }),
        },
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          typeof data?.detail === 'string'
            ? data.detail
            : `La demande a échoué (${response.status}).`,
        );
      }

      const data = await response.json();

      if (typeof data.content !== 'string' || !data.content.trim()) {
        throw new Error('Le modèle a renvoyé une réponse vide.');
      }

      setMessages([
        ...historique,
        { role: 'assistant', content: data.content },
      ]);
      setQuestion('');
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Impossible de contacter le serveur Python.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <div className="section-heading">
        <h2>Assistant IA</h2>
        <button
          type="button"
          className="secondary-button"
          disabled={loading}
          onClick={() => {
            setMessages([]);
            setQuestion('');
            setError('');
          }}
        >
          Nouvelle conversation
        </button>
      </div>

      <p className="helper-text">
        Demande-moi de consulter tes tâches personnelles.
      </p>

      <div
        role="log"
        aria-label="Conversation avec l’assistant"
        style={{ maxHeight: 360, overflowY: 'auto' }}
      >
        {messages.map((message, index) => (
          <div
            key={index}
            style={{ margin: '16px 0', overflowWrap: 'anywhere' }}
          >
            <strong>
              {message.role === 'user' ? 'Toi' : 'Assistant'}
            </strong>
            <p style={{ whiteSpace: 'pre-wrap' }}>
              {message.content}
            </p>
          </div>
        ))}
      </div>

      {loading && <p role="status">Qwen prépare sa réponse…</p>}
      {error && <p className="notice error" role="alert">{error}</p>}

      <form className="vertical-form" onSubmit={envoyer}>
        <label htmlFor="agent-question">Ton message</label>
        <input
          id="agent-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Quelles sont mes tâches ?"
          disabled={loading}
          maxLength={2000}
          required
        />
        <button
          type="submit"
          className="primary-button"
          disabled={loading || !question.trim()}
        >
          {loading ? 'Un instant…' : 'Envoyer'}
        </button>
      </form>
    </section>
  );
}