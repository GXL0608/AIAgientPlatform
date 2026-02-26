'use client';

import { useState, useRef, useEffect } from 'react';
import { useParams } from 'next/navigation';

const AGENT_NAMES: Record<string, string> = {
  'primary-english': '小学英语老师',
  'junior-english': '初中英语老师',
  'senior-english': '高中英语老师',
  'college-english': '大学英语老师',
  'toefl-english': '托福/雅思老师',
};

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatPage() {
  const params = useParams();
  const agentId = params.id as string;
  const agentName = AGENT_NAMES[agentId] ?? 'AI 老师';

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `你好！我是你的${agentName}。今天想学什么？\n\n• 和我对话练习\n• 让我出题测试\n• 问我任何问题`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    const text = input.trim();
    if (!text || isStreaming) return;

    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsStreaming(true);

    const aiMsg: ChatMessage = { id: `a_${Date.now()}`, role: 'assistant', content: '' };
    setMessages((prev) => [...prev, aiMsg]);

    const mockReply = `这是${agentName}的模拟回复。实际运行中会通过 SSE 流式连接后端 AI 服务，根据教材和你的学习进度给出个性化回答。`;
    let i = 0;
    const interval = setInterval(() => {
      if (i < mockReply.length) {
        i++;
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { ...updated[updated.length - 1], content: mockReply.slice(0, i) };
          return updated;
        });
      } else {
        clearInterval(interval);
        setIsStreaming(false);
      }
    }, 25);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', maxWidth: 800, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #E5E7EB', backgroundColor: '#FFF' }}>
        <a href="/" style={{ fontSize: 14, color: '#6B7280' }}>← 返回</a>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginTop: 4 }}>{agentName}</h2>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              marginBottom: 12,
            }}
          >
            {msg.role === 'assistant' && (
              <div style={{
                width: 34, height: 34, borderRadius: 17, backgroundColor: '#4F46E5',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#FFF', fontSize: 14, fontWeight: 600, marginRight: 8, flexShrink: 0,
              }}>
                {agentName[0]}
              </div>
            )}
            <div
              style={{
                maxWidth: '70%',
                padding: '10px 14px',
                borderRadius: 16,
                backgroundColor: msg.role === 'user' ? '#4F46E5' : '#FFF',
                color: msg.role === 'user' ? '#FFF' : '#1F2937',
                fontSize: 15,
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
                boxShadow: msg.role === 'assistant' ? '0 1px 3px rgba(0,0,0,0.04)' : 'none',
              }}
            >
              {msg.content}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        display: 'flex', alignItems: 'flex-end', padding: '12px 20px',
        borderTop: '1px solid #E5E7EB', backgroundColor: '#FFF', gap: 10,
      }}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
          placeholder="输入消息..."
          rows={1}
          style={{
            flex: 1, padding: '10px 14px', borderRadius: 12, border: '1px solid #E5E7EB',
            fontSize: 15, resize: 'none', outline: 'none', fontFamily: 'inherit',
          }}
        />
        <button
          onClick={sendMessage}
          disabled={!input.trim() || isStreaming}
          style={{
            padding: '10px 20px', borderRadius: 12, border: 'none',
            backgroundColor: input.trim() && !isStreaming ? '#4F46E5' : '#D1D5DB',
            color: '#FFF', fontSize: 15, fontWeight: 600, cursor: 'pointer',
          }}
        >
          发送
        </button>
      </div>
    </div>
  );
}
