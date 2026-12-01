import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { chatExplain } from '../api/chat';
import { useLanguage } from '../context/LanguageContext';
import { speak, stopSpeaking, type SpeechHandle } from '../utils/speech';
import { apiErrorMessage } from '../utils/apiError';
import avaWarm from '../assets/ava/ava-warm.png';
import type { ChatMessage } from '../types/ui';

interface ChatPanelProps {
  assessmentId: string;
}

// Chat input on ResultPage (Phase 4): grounded strictly in this assessment's
// own data via /chat/explain. Dr. Ava optionally speaks each answer aloud —
// the speaker toggle lets the user turn that off without losing the chat.
function ChatPanel({ assessmentId }: ChatPanelProps) {
  const { t } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const cancelRef = useRef<SpeechHandle | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, loading]);

  useEffect(
    () => () => {
      cancelRef.current?.cancel();
      stopSpeaking();
    },
    []
  );

  const handleSend = async () => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    setError('');
    setQuestion('');
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setLoading(true);

    try {
      const response = await chatExplain(assessmentId, trimmed);
      const answer = response?.data?.answer || '';

      setMessages((prev) => {
        const next: ChatMessage[] = [...prev, { role: 'assistant', text: answer }];
        if (voiceEnabled && answer) {
          const index = next.length - 1;
          cancelRef.current?.cancel();
          cancelRef.current = speak(answer, {
            onStart: () => setSpeakingIndex(index),
            onEnd: () => setSpeakingIndex((current) => (current === index ? null : current)),
          });
        }
        return next;
      });
    } catch (err) {
      setError(apiErrorMessage(err, t('chat.errorFallback')));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const toggleVoice = () => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) {
        cancelRef.current?.cancel();
        stopSpeaking();
        setSpeakingIndex(null);
      }
      return next;
    });
  };

  return (
    <div className="chat-panel">
      <div className="chat-panel-header">
        <span className="chat-panel-title">
          <img src={avaWarm} alt="" className="chat-avatar" />
          {t('chat.title')}
        </span>
        <button
          type="button"
          className={`chat-voice-toggle ${voiceEnabled ? 'chat-voice-toggle--on' : ''}`}
          onClick={toggleVoice}
          aria-pressed={voiceEnabled}
          title={voiceEnabled ? t('chat.voiceOff') : t('chat.voiceOn')}
        >
          {voiceEnabled ? <SpeakerOnIcon /> : <SpeakerOffIcon />}
        </button>
      </div>
      <p className="chat-panel-hint">{t('chat.hint')}</p>

      {messages.length > 0 && (
        <div className="chat-messages" ref={listRef}>
          {messages.map((message, i) => (
            <div key={i} className={`chat-row chat-row--${message.role}`}>
              {message.role === 'assistant' && <img src={avaWarm} alt="" className="chat-avatar" />}
              <div className={`chat-message chat-message--${message.role}`}>
                {message.role === 'assistant' && speakingIndex === i && (
                  <span className="chat-message-speaking">{t('chat.speaking')}</span>
                )}
                <ChatText text={message.text} />
              </div>
            </div>
          ))}
          {loading && (
            <div className="chat-row chat-row--assistant">
              <img src={avaWarm} alt="" className="chat-avatar" />
              <div className="chat-message chat-message--assistant chat-message--loading">
                <span className="spinner"></span>
                {t('chat.thinking')}
              </div>
            </div>
          )}
        </div>
      )}

      {error && <div className="form-error chat-panel-error">{error}</div>}

      <div className="chat-input-row">
        <textarea
          className="form-input chat-input"
          rows={1}
          placeholder={t('chat.placeholder')}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
        />
        <button
          type="button"
          className="btn-primary chat-send-btn"
          onClick={handleSend}
          disabled={loading || !question.trim()}
        >
          {loading ? <span className="spinner"></span> : t('chat.send')}
        </button>
      </div>
    </div>
  );
}

const INLINE_MARKUP = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*]+\*)/g;

function ChatText({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((line, i) => {
        const isHeading = /^#{1,6}\s+/.test(line);
        const body = line.replace(/^#{1,6}\s+/, '');
        const content = body.split(INLINE_MARKUP).map((part, j) => {
          if (part.startsWith('***') && part.endsWith('***')) {
            return <strong key={j}><em>{part.slice(3, -3)}</em></strong>;
          }
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={j}>{part.slice(2, -2)}</strong>;
          }
          if (part.startsWith('*') && part.endsWith('*')) {
            return <em key={j}>{part.slice(1, -1)}</em>;
          }
          return part;
        });
        return <p key={i}>{isHeading ? <strong>{content}</strong> : content}</p>;
      })}
    </>
  );
}

function SpeakerOnIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 6h2.5L8 3v10L4.5 10H2V6z" fill="currentColor" />
      <path
        d="M10.5 5.5c1 .8 1 4.2 0 5M12.3 4c1.8 1.6 1.8 6.4 0 8"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SpeakerOffIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 6h2.5L8 3v10L4.5 10H2V6z" fill="currentColor" />
      <path d="M10.5 5.5l4 5M14.5 5.5l-4 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export default ChatPanel;
