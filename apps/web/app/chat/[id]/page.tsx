'use client';

import { useState, useRef, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { apiClient } from '../../providers';

const AGENT_VISUALS: Record<string, { icon: string; color: string }> = {
  'primary-english': { icon: '🎒', color: '#10B981' },
  'junior-english': { icon: '📚', color: '#4F46E5' },
  'senior-english': { icon: '🎯', color: '#F59E0B' },
  'college-english': { icon: '🎓', color: '#8B5CF6' },
  'toefl-english': { icon: '✈️', color: '#EC4899' },
};

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatPage() {
  const params = useParams();
  const agentId = params.id as string;
  const visual = AGENT_VISUALS[agentId] || { icon: '🤖', color: '#4F46E5' };

  const [agentName, setAgentName] = useState('AI 老师');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const initRef = useRef(false);

  // 初始化：获取 agent 信息 + 创建对话
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    (async () => {
      try {
        const agent = await apiClient.getAgent(agentId);
        setAgentName(agent.name);
        const conv = await apiClient.createConversation(agentId, `与${agent.name}的对话`);
        setConversationId(conv.id);
        setMessages([{
          id: 'welcome', role: 'assistant',
          content: `你好！我是你的${agent.name}。今天想学什么？\n\n• 和我对话练习\n• 让我出题测试\n• 问我任何问题\n\n随时开始吧！`,
        }]);
      } catch {
        setMessages([{ id: 'err', role: 'assistant', content: '加载失败，请刷新重试。' }]);
      }
    })();
  }, [agentId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 150) + 'px';
    }
  }, [input]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || isStreaming || !conversationId) return;

    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsStreaming(true);

    const aiMsg: ChatMessage = { id: `a_${Date.now()}`, role: 'assistant', content: '' };
    setMessages((prev) => [...prev, aiMsg]);

    try {
      const res = await apiClient.streamChat({ conversationId, content: text, agentId });
      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const data = line.slice(6);
            if (data === '[DONE]') break;
            try {
              const parsed = JSON.parse(data);
              fullContent += parsed.content;
              setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = { ...updated[updated.length - 1], content: fullContent };
                return updated;
              });
            } catch {}
          }
        }
      }
    } catch {
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = { ...updated[updated.length - 1], content: '回复失败，请重试。' };
        return updated;
      });
    }
    setIsStreaming(false);
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="chat-header-agent">
          <div className="chat-header-icon" style={{ background: visual.color }}>{visual.icon}</div>
          <div><div className="chat-header-name">{agentName}</div></div>
        </div>
      </div>
      <div className="chat-messages">
        <div className="chat-messages-inner">
          {messages.map((msg) => (
            <div key={msg.id} className={`chat-msg ${msg.role === 'user' ? 'chat-msg-user' : 'chat-msg-ai'}`}>
              {msg.role === 'assistant' && (
                <div className="chat-msg-avatar" style={{ background: visual.color }}>{visual.icon}</div>
              )}
              <div className={`chat-msg-bubble ${msg.role === 'user' ? 'user' : 'ai'}`}>{msg.content}</div>
            </div>
          ))}
          {isStreaming && <div className="chat-typing"><span></span><span></span><span></span></div>}
          <div ref={messagesEndRef} />
        </div>
      </div>
      <div className="chat-input-area">
        <div className="chat-input-wrapper">
          <textarea
            ref={textareaRef} className="chat-input" value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            placeholder={`向${agentName}提问...`} rows={1}
          />
          <div className="chat-input-actions">
            <button className={`chat-send-btn ${input.trim() && !isStreaming ? 'active' : ''}`} onClick={sendMessage} disabled={!input.trim() || isStreaming}>↑</button>
          </div>
        </div>
      </div>
    </div>
  );
}
