import Link from 'next/link';

const AGENTS = [
  { id: 'primary-english', name: '小学英语老师', stage: '小学', style: '趣味互动，寓教于乐', tags: ['口语', '听力'] },
  { id: 'junior-english', name: '初中英语老师', stage: '初中', style: '中考冲刺，重点突破', tags: ['作文批改', '语法'] },
  { id: 'senior-english', name: '高中英语老师', stage: '高中', style: '高考导向，系统提升', tags: ['口语', '作文批改'] },
  { id: 'college-english', name: '大学英语老师', stage: '大学', style: '四六级备考，高效通关', tags: ['作文批改', '阅读'] },
  { id: 'toefl-english', name: '托福/雅思老师', stage: '留学', style: '留学备考，全面突破', tags: ['口语', '听力', '写作'] },
];

const STAGES = ['小学', '初中', '高中', '大学', '留学'];

export default function HomePage() {
  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '40px 20px' }}>
      {/* Header */}
      <h1 style={{ fontSize: 32, fontWeight: 700, color: '#111827' }}>
        今天想学什么？
      </h1>
      <p style={{ fontSize: 16, color: '#6B7280', marginTop: 8 }}>
        选择你的 AI 老师，开始学习
      </p>

      {/* 学段标签 */}
      <div style={{ display: 'flex', gap: 8, marginTop: 24 }}>
        {STAGES.map((s) => (
          <button
            key={s}
            style={{
              padding: '8px 16px',
              borderRadius: 20,
              border: 'none',
              backgroundColor: '#EEF2FF',
              color: '#4F46E5',
              fontSize: 14,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            {s}
          </button>
        ))}
      </div>

      {/* AI 老师列表 */}
      <h2 style={{ fontSize: 20, fontWeight: 600, marginTop: 32, marginBottom: 12 }}>
        英语老师
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {AGENTS.map((agent) => (
          <Link key={agent.id} href={`/chat/${agent.id}`}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: '#FFFFFF',
                borderRadius: 14,
                padding: 16,
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                cursor: 'pointer',
                transition: 'box-shadow 0.2s',
              }}
            >
              <div
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: 25,
                  backgroundColor: '#4F46E5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFF',
                  fontSize: 20,
                  fontWeight: 600,
                  flexShrink: 0,
                }}
              >
                {agent.name[0]}
              </div>
              <div style={{ marginLeft: 14, flex: 1 }}>
                <div style={{ fontSize: 16, fontWeight: 600, color: '#111827' }}>
                  {agent.name}
                </div>
                <div style={{ fontSize: 13, color: '#6B7280', marginTop: 2 }}>
                  {agent.style}
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                  <span
                    style={{
                      fontSize: 12,
                      padding: '2px 8px',
                      borderRadius: 10,
                      backgroundColor: '#EEF2FF',
                      color: '#4F46E5',
                    }}
                  >
                    {agent.stage}
                  </span>
                  {agent.tags.map((tag) => (
                    <span
                      key={tag}
                      style={{
                        fontSize: 12,
                        padding: '2px 8px',
                        borderRadius: 10,
                        backgroundColor: '#F3F4F6',
                        color: '#6B7280',
                      }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
