'use client';

import { useState, useRef, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { apiClient } from '../../providers';

const STAGE_COLORS: Record<string, string> = {
  primary: '#10B981', junior_high: '#4F46E5', senior_high: '#F59E0B',
  college: '#8B5CF6', abroad: '#EC4899',
};

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function ChatPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params.id as string;
  const mode = searchParams.get('mode'); // 'resume' = 恢复已有对话

  const [agent, setAgent] = useState<any>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [agentId, setAgentId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const initRef = useRef(false);

  const agentName = agent?.name || 'AI 老师';
  const agentIcon = agent?.avatar || '🤖';
  const agentColor = STAGE_COLORS[agent?.stage] || '#4F46E5';

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    (async () => {
      try {
        if (mode === 'resume') {
          // 恢复已有对话：id 是 conversationId
          const conv = await apiClient.getConversation(id);
          if (!conv) { setMessages([{ id: 'err', role: 'assistant', content: '对话不存在。' }]); return; }
          setConversationId(conv.id);
          setAgentId(conv.agentId);
          const agentData = await apiClient.getAgent(conv.agentId);
          setAgent(agentData);
          const history = await apiClient.getMessages(id);
          if (history && history.length > 0) {
            setMessages(history.map((m: any) => ({ id: m.id, role: m.role, content: m.content })));
          } else {
            setMessages([{ id: 'welcome', role: 'assistant', content: agentData.welcomeMessage || `你好！我是${agentData.name}。` }]);
          }
        } else {
          // 新对话：id 是 agentId，先查找是否有活跃对话
          const agentData = await apiClient.getAgent(id);
          setAgent(agentData);
          setAgentId(id);
          const existing = await apiClient.findActiveConversation(id);
          if (existing) {
            setConversationId(existing.id);
            const history = await apiClient.getMessages(existing.id);
            if (history && history.length > 0) {
              setMessages(history.map((m: any) => ({ id: m.id, role: m.role, content: m.content })));
            } else {
              const defaultWelcome = agentData.welcomeMessage || `你好！我是你的${agentData.name}。今天想学什么？`;
              setMessages([{ id: 'welcome', role: 'assistant', content: defaultWelcome }]);
            }
          } else {
            const conv = await apiClient.createConversation(id, `与${agentData.name}的对话`);
            setConversationId(conv.id);
            const defaultWelcome = agentData.welcomeMessage || `你好！我是你的${agentData.name}。今天想学什么？\n\n• 和我对话练习\n• 让我出题测试\n• 问我任何问题\n\n随时开始吧！`;
            setMessages([{ id: 'welcome', role: 'assistant', content: defaultWelcome }]);
          }
        }
      } catch {
        setMessages([{ id: 'err', role: 'assistant', content: '加载失败，请刷新重试。' }]);
      }
    })();
  }, [id, mode]);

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
    if (!text || isStreaming || !conversationId || !agentId) return;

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
          <div className="chat-header-icon" style={{ background: agentColor }}>{agentIcon}</div>
          <div><div className="chat-header-name">{agentName}</div></div>
        </div>
      </div>
      <div className="chat-messages">
        <div className="chat-messages-inner">
          {messages.map((msg) => (
            <div key={msg.id} className={`chat-msg ${msg.role === 'user' ? 'chat-msg-user' : 'chat-msg-ai'}`}>
              {msg.role === 'assistant' && (
                <div className="chat-msg-avatar" style={{ background: agentColor }}>{agentIcon}</div>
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
