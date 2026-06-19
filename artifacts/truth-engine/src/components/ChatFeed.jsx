// src/components/ChatFeed.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useEngine } from '../contexts/EngineContext';
import { useAuth } from '../contexts/AuthContext';
import { 
  ArrowUp, 
  HelpCircle, 
  Bookmark, 
  BookmarkCheck, 
  ExternalLink, 
  ShieldAlert, 
  Award, 
  FileText, 
  ChevronDown, 
  ChevronUp, 
  Scale, 
  Menu,
  Sun,
  Moon,
  Trash2,
  Paperclip,
  CheckCircle,
  Clock,
  Sparkles,
  Search,
  Database
} from 'lucide-react';

// Custom lightweight Markdown-to-HTML parser for ChatGPT style clean typography
const formatMarkdown = (text) => {
  if (!text) return '';

  // Clean redundant synthesis report notes/headers
  let cleanText = text
    .replace(/^Rule-Based Summary:\s*/i, '')
    .replace(/^\*Note: This synthesis report was compiled deterministically on your local device using TruthEngine's client-side rule-based fact comparison and deduplication algorithms \(zero AI model tokens used\)\.\*/i, '')
    .trim();

  const lines = cleanText.split('\n');
  let inList = false;
  const processedLines = [];

  for (let line of lines) {
    let trimmed = line.trim();

    // Headers
    if (trimmed.startsWith('### ')) {
      if (inList) { processedLines.push('</ul>'); inList = false; }
      processedLines.push(`<h4 class="md-h4">${trimmed.slice(4)}</h4>`);
      continue;
    }
    if (trimmed.startsWith('## ')) {
      if (inList) { processedLines.push('</ul>'); inList = false; }
      processedLines.push(`<h3 class="md-h3">${trimmed.slice(3)}</h3>`);
      continue;
    }
    if (trimmed.startsWith('# ')) {
      if (inList) { processedLines.push('</ul>'); inList = false; }
      processedLines.push(`<h2 class="md-h2">${trimmed.slice(2)}</h2>`);
      continue;
    }

    // Unordered list items
    const listMatch = trimmed.match(/^[-*+]\s+(.*)/);
    const numListMatch = trimmed.match(/^\d+\.\s+(.*)/);
    if (listMatch || numListMatch) {
      if (!inList) {
        processedLines.push('<ul class="md-ul">');
        inList = true;
      }
      const itemText = listMatch ? listMatch[1] : numListMatch[1];
      processedLines.push(`<li class="md-li">${itemText}</li>`);
      continue;
    }

    // End list if needed
    if (inList && trimmed !== '') {
      processedLines.push('</ul>');
      inList = false;
    }

    if (trimmed === '') {
      processedLines.push('<div class="md-space"></div>');
    } else {
      processedLines.push(`<p class="md-p">${trimmed}</p>`);
    }
  }

  if (inList) {
    processedLines.push('</ul>');
  }

  let result = processedLines.join('\n');

  // Bold
  result = result.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  // Italic
  result = result.replace(/\*(.*?)\*/g, '<em>$1</em>');
  // Monospace
  result = result.replace(/`(.*?)`/g, '<code class="md-code">$1</code>');

  return result;
};

// Render citation index tags inline
const renderCitations = (htmlText, sources = []) => {
  if (!htmlText) return '';
  return htmlText.replace(/\[(\d+)\]/g, (match, num) => {
    const index = parseInt(num);
    const source = sources.find(s => s.index === index);
    const title = source ? source.title.replace(/"/g, '&quot;') : `Source [${index}]`;
    const url = source ? source.url : '#';
    return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="citation-pin" title="${title}">${index}</a>`;
  });
};

export default function ChatFeed({ setSidebarOpen, sidebarOpen }) {
  const { 
    executeSearch, 
    loading, 
    statusText, 
    activeMessages, 
    savedItems, 
    toggleSaveResult,
    settings,
    saveSettings,
    dailyUsage,
    searchFocus,
    setSearchFocus,
    searchTimeframe,
    setSearchTimeframe
  } = useEngine();

  const [query, setQuery] = useState('');
  const [showEvidenceId, setShowEvidenceId] = useState({});
  const [expandedSourceId, setExpandedSourceId] = useState({});
  const [darkMode, setDarkMode] = useState(true);
  const feedEndRef = useRef(null);

  // Auto-scroll when active messages change
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages]);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setDarkMode(isDark);
  }, []);

  const toggleTheme = () => {
    if (darkMode) {
      document.documentElement.classList.remove('dark');
      setDarkMode(false);
      localStorage.setItem('te_theme', 'light');
    } else {
      document.documentElement.classList.add('dark');
      setDarkMode(true);
      localStorage.setItem('te_theme', 'dark');
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;
    executeSearch(query.trim());
    setQuery('');
  };

  const suggestions = [
    { title: "Artemis II Launch", desc: "NASA crew lunar flight timing & objectives" },
    { title: "Superconductivity Status", desc: "Room-temperature claims & peer verifications" },
    { title: "Fed Interest Rates", desc: "Historic Targets set by FOMC in 2025/2026" },
    { title: "AI Safety Accords", desc: "Bilateral agreements between US & UK" }
  ];

  const handleSuggestionClick = (s) => {
    if (loading) return;
    executeSearch(s.title + " " + s.desc);
  };

  const toggleEvidence = (msgId) => {
    setShowEvidenceId(prev => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const toggleSourceExpand = (sourceIdx) => {
    setExpandedSourceId(prev => ({ ...prev, [sourceIdx]: !prev[sourceIdx] }));
  };

  const getConfidenceColor = (score) => {
    if (score >= 80) return 'var(--success)';
    if (score >= 50) return 'var(--warning)';
    return 'var(--error)';
  };

  return (
    <div className="chat-area">
      {/* Mobile Nav Header */}
      <header className="mobile-nav-header">
        <button className="input-option-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
          <Menu size={20} />
        </button>
        <span style={{ fontWeight: 'bold', fontSize: '1rem' }}>TruthEngine</span>
        <button className="input-option-btn" onClick={toggleTheme}>
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>

      {/* Desktop Header Quick Theme Action */}
      <div style={{ position: 'absolute', top: '1rem', right: '1.5rem', zIndex: 5, display: 'flex', gap: '0.5rem' }} className="hide-mobile">
        <button className="btn btn-secondary btn-icon" onClick={toggleTheme} title="Toggle theme">
          {darkMode ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      {/* Chat Messages Feed */}
      <div className="chat-feed">
        {activeMessages.length === 0 ? (
          /* Welcome Screen */
          <div className="welcome-container">
            <div className="welcome-logo-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '2.5rem', height: '2.5rem' }}>
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <circle cx="12" cy="11" r="3"/>
                <line x1="12" y1="14" x2="12" y2="17"/>
              </svg>
            </div>
            <h1 className="welcome-title">Where should we search?</h1>
            
            <div className="quick-suggestions">
              {suggestions.map((s, idx) => (
                <button
                  key={idx}
                  className="suggestion-pill-card"
                  onClick={() => handleSuggestionClick(s)}
                >
                  <span className="suggestion-pill-title">{s.title}</span>
                  <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>{s.desc}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Messages List */
          <div className="chat-feed-container">
            {activeMessages.map((msg) => (
              <div key={msg.id} className={`message-bubble ${msg.role}`}>
                
                {msg.role === 'user' ? (
                  /* User Bubble */
                  <div className="message-bubble-content">
                    {msg.content}
                  </div>
                ) : (
                  /* Assistant Bubble */
                  <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                    <div className="assistant-avatar-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: '0.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="asst-avatar">T</div>
                        <span className="asst-name" style={{ fontWeight: '700', fontSize: '0.9rem' }}>TruthEngine</span>
                      </div>
                      
                      {msg.results && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          {msg.results.routedEngine && (
                            <span className="badge-engine">{msg.results.routedEngine}</span>
                          )}
                          {msg.results.confidenceScore && (
                            <span className="badge-confidence" style={{ 
                              backgroundColor: `${getConfidenceColor(msg.results.confidenceScore)}12`,
                              borderColor: `${getConfidenceColor(msg.results.confidenceScore)}40`,
                              color: getConfidenceColor(msg.results.confidenceScore)
                            }}>
                              {msg.results.confidenceScore}% Trust
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {msg.loading && (
                      /* Pipeline Tracer Animation Widget */
                      <div className="pipeline-tracer-container">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                          <div className="chat-spinner"></div>
                          <span style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--accent)' }}>
                            {msg.statusText || statusText}
                          </span>
                        </div>
                        
                        <div className="pipeline-steps-list">
                          {msg.trace?.map((t) => (
                            <div key={t.id} className={`pipeline-step-item ${t.status}`}>
                              <div className="pipeline-step-status-icon">
                                {t.status === 'done' && <CheckCircle size={10} style={{ color: 'var(--success)' }} />}
                                {t.status === 'active' && <Clock size={10} className="spinner-rotate" style={{ color: 'var(--accent)' }} />}
                                {t.status === 'pending' && <span style={{ fontSize: '0.5rem', opacity: 0.35 }}>○</span>}
                              </div>
                              <div className="pipeline-step-details">
                                <div className="pipeline-step-label">{t.label}</div>
                                <div className="pipeline-step-text">{t.text}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {msg.error && (
                      /* Error bubble */
                      <div className="alert-box alert-error">
                        <ShieldAlert size={16} />
                        <span>Search failed: {msg.errorMessage}</span>
                      </div>
                    )}

                    {msg.results && (
                      /* Structured Factual Output */
                      <div className="result-layout" style={{ width: '100%' }}>
                        
                        {/* Compact Cite Sources row (Perplexity-style favicons) */}
                        {msg.results.sources && msg.results.sources.length > 0 && (
                          <div className="cited-sources-compact-row">
                            {msg.results.sources.map((source) => {
                              let domain = '';
                              try {
                                domain = new URL(source.url).hostname.replace('www.', '');
                              } catch (_) {
                                domain = 'Source';
                              }
                              const faviconUrl = `https://www.google.com/s2/favicons?sz=64&domain=${domain}`;
                              return (
                                <div 
                                  key={source.index} 
                                  className={`source-chip ${expandedSourceId[source.index] ? 'active' : ''}`}
                                  onClick={() => toggleSourceExpand(source.index)}
                                >
                                  <span className="source-chip-index">{source.index}</span>
                                  <img 
                                    src={faviconUrl} 
                                    alt={domain} 
                                    onError={(e) => { e.target.style.display = 'none'; }} 
                                    className="source-chip-icon"
                                  />
                                  <span className="source-chip-domain">{domain}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Inline Expandable Raw Content Preview Panels */}
                        {msg.results.sources?.map((source) => {
                          if (!expandedSourceId[source.index]) return null;
                          return (
                            <div key={`preview-${source.index}`} className="source-preview-panel">
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                                <strong style={{ fontSize: '0.75rem', color: 'var(--accent)' }}>[{source.index}] {source.title}</strong>
                                <a href={source.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem', textDecoration: 'none' }}>
                                  Visit website <ExternalLink size={10} />
                                </a>
                              </div>
                              <div className="source-preview-text">
                                {source.snippet || 'No scraped content body available.'}
                              </div>
                            </div>
                          );
                        })}

                        {/* Detailed Answer parsed markdown with citation tags */}
                        <div style={{ marginTop: '0.5rem' }}>
                          <div 
                            className="answer-detailed-box"
                            dangerouslySetInnerHTML={{ __html: renderCitations(formatMarkdown(msg.results.detailedAnswer), msg.results.sources) }}
                          />
                        </div>

                        {/* Contradictions / Bias found */}
                        {msg.results.contradictions && (
                          <div className="alert-box alert-warning" style={{ margin: '0.75rem 0', padding: '0.75rem' }}>
                            <Scale size={16} style={{ flexShrink: 0 }} />
                            <div style={{ fontSize: '0.825rem' }}>
                              <strong>Sources Conflict:</strong> {msg.results.contradictions}
                            </div>
                          </div>
                        )}

                        {/* Chronological Timeline (Rendered only if valid timeline elements are present) */}
                        {msg.results.timeline && msg.results.timeline.length >= 2 && (
                          <div className="card timeline-card-wrapper" style={{ padding: '1.25rem', marginTop: '1rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
                              <span style={{ fontSize: '1rem' }}>📅</span>
                              <span style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>Chronological Timeline</span>
                            </div>
                            <div className="vertical-timeline-flow">
                              {msg.results.timeline.map((event, idx) => (
                                <div key={idx} className="timeline-node">
                                  <div className="timeline-node-time">{event.date}</div>
                                  <div className="timeline-node-body">
                                    <p style={{ margin: '0', fontSize: '0.8rem', color: 'var(--text-primary)' }}>
                                      {event.event}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Dynamic Specifications / Metric Tables (Excludes failed scrapes tables) */}
                        {msg.results.tables && msg.results.tables.length > 0 && 
                          msg.results.tables.filter(table => 
                            table.rows && table.rows.length > 0 && 
                            !table.rows.some(row => row.some(cell => typeof cell === 'string' && (cell.toLowerCase().includes('failed') || cell.toLowerCase().includes('[scrape'))))
                          ).map((table, tIdx) => (
                            <div key={tIdx} className="card table-card-wrapper" style={{ padding: '1.25rem', marginTop: '1rem', overflowX: 'auto' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                                <span style={{ fontSize: '1rem' }}>📊</span>
                                <span style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>{table.title || 'Extracted Factual Matrix'}</span>
                              </div>
                              <table className="modern-facts-table">
                                <thead>
                                  <tr>
                                    {table.headers.map((h, hIdx) => (
                                      <th key={hIdx}>{h}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {table.rows.map((row, rIdx) => (
                                    <tr key={rIdx}>
                                      {row.map((cell, cIdx) => (
                                        <td key={cIdx}>{cell}</td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ))
                        }

                        {/* Suggested Follow-up Questions pills */}
                        {msg.results.followUpQuestions && msg.results.followUpQuestions.length > 0 && (
                          <div style={{ marginTop: '1.25rem' }}>
                            <span style={{ fontSize: '0.7rem', fontWeight: 'bold', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem', letterSpacing: '0.02em' }}>SUGGESTED FOLLOW-UPS</span>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                              {msg.results.followUpQuestions.map((qText, qIdx) => (
                                <button
                                  key={qIdx}
                                  type="button"
                                  className="follow-up-pill-btn"
                                  onClick={() => executeSearch(qText)}
                                >
                                  <span>{qText}</span>
                                  <span style={{ color: 'var(--accent)', marginLeft: '0.25rem' }}>→</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Save Bookmark button */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
                          <button 
                            className="btn btn-secondary"
                            onClick={() => toggleSaveResult(msg.results)}
                            style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem', gap: '0.25rem' }}
                          >
                            {savedItems.some(item => item.id === msg.results.id) ? (
                              <>
                                <BookmarkCheck size={12} style={{ color: 'var(--success)' }} />
                                <span style={{ color: 'var(--success)' }}>Saved</span>
                              </>
                            ) : (
                              <>
                                <Bookmark size={12} />
                                <span>Save Report</span>
                              </>
                            )}
                          </button>
                        </div>

                      </div>
                    )}
                  </div>
                )}

              </div>
            ))}
            <div ref={feedEndRef} />
          </div>
        )}
      </div>

      {/* Bottom Sticky Search Console */}
      <div className="chat-input-sticky">
        <div className="chat-input-container">
          
          {/* Perplexity-style Search Focus, Timeframe, and Synthesis selection row */}
          <div className="input-filters-row">
            <div className="focus-filters-group">
              <span className="filter-label">Focus:</span>
              {[
                { id: 'all', label: 'All', icon: '🌐' },
                { id: 'academic', label: 'Academic', icon: '🎓' },
                { id: 'government', label: 'Gov', icon: '🏛️' },
                { id: 'news', label: 'News', icon: '📰' },
                { id: 'docs', label: 'Official Docs', icon: '📄' }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`focus-filter-btn ${searchFocus === f.id ? 'active' : ''}`}
                  onClick={() => setSearchFocus(f.id)}
                >
                  <span style={{ marginRight: '0.2rem' }}>{f.icon}</span>
                  <span>{f.label}</span>
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span className="filter-label">Engine:</span>
                <div style={{ display: 'flex', backgroundColor: 'var(--bg-input)', border: '1px solid var(--card-border)', borderRadius: '12px', padding: '0.15rem' }}>
                  <button 
                    type="button" 
                    className={`focus-filter-btn ${settings.synthesisMode === 'ai' ? 'active' : ''}`}
                    onClick={() => saveSettings({ ...settings, synthesisMode: 'ai' })}
                    style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', border: 'none', margin: '0' }}
                  >
                    AI 🤖
                  </button>
                  <button 
                    type="button" 
                    className={`focus-filter-btn ${settings.synthesisMode === 'rule-based' ? 'active' : ''}`}
                    onClick={() => saveSettings({ ...settings, synthesisMode: 'rule-based' })}
                    style={{ fontSize: '0.7rem', padding: '0.15rem 0.4rem', border: 'none', margin: '0' }}
                  >
                    Rules ⚙️
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span className="filter-label">Time:</span>
                <select
                  className="timeframe-select"
                  value={searchTimeframe}
                  onChange={(e) => setSearchTimeframe(e.target.value)}
                >
                  <option value="anytime">Anytime</option>
                  <option value="d">Past 24h</option>
                  <option value="w">Past Week</option>
                  <option value="m">Past Month</option>
                  <option value="y">Past Year</option>
                </select>
              </div>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="chat-input-pill">
            <button type="button" className="input-option-btn" title="Attach context options">
              <Paperclip size={18} />
            </button>
            <input
              type="text"
              className="chat-input-field"
              placeholder="Ask anything or lookup web facts..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={loading}
            />
            <button 
              type="submit" 
              className="btn btn-primary btn-icon" 
              style={{ width: '32px', height: '32px', borderRadius: '50%' }}
              disabled={loading || !query.trim()}
            >
              <ArrowUp size={16} />
            </button>
          </form>
          
          <div style={{ display: 'flex', justifyContent: 'center', fontSize: '0.7rem', color: 'var(--text-muted)', gap: '1rem', marginTop: '0.25rem' }}>
            <span>Limit: {dailyUsage.count} / {settings.dailyLimit} queries</span>
            <span>•</span>
            <span>Synthesis: {settings.synthesisMode === 'rule-based' ? 'Deterministic local rules' : `AI (${settings.llmProvider.toUpperCase()})`}</span>
            <span>•</span>
            <span>Zero-Knowledge Verification Mode</span>
          </div>
        </div>
      </div>
      
      <style>{`
        .hide-mobile {
          display: flex;
        }

        .input-filters-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.5rem;
          padding: 0 0.5rem;
          flex-wrap: wrap;
          gap: 0.5rem;
        }

        .focus-filters-group {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          flex-wrap: wrap;
        }

        .filter-label {
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--text-secondary);
          margin-right: 0.15rem;
          letter-spacing: 0.05em;
        }

        .focus-filter-btn {
          display: flex;
          align-items: center;
          background-color: var(--bg-input);
          border: 1px solid var(--card-border);
          border-radius: var(--radius-sm);
          color: var(--text-secondary);
          font-size: 0.75rem;
          font-weight: 600;
          padding: 0.25rem 0.5rem;
          cursor: pointer;
          transition: all 0.2s;
        }

        .focus-filter-btn:hover, .focus-filter-btn.active {
          background-color: var(--accent-light);
          border-color: var(--accent);
          color: var(--text-primary);
        }

        .timeframe-select {
          background-color: var(--bg-input);
          border: 1px solid var(--card-border);
          border-radius: var(--radius-sm);
          color: var(--text-primary);
          font-size: 0.75rem;
          font-weight: 600;
          padding: 0.2rem 0.4rem;
          outline: none;
          cursor: pointer;
        }

        /* 4-Layer UI styling elements */
        .pipeline-tracer-container {
          background-color: rgba(255, 255, 255, 0.01);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-md);
          padding: 1rem;
          margin: 0.5rem 0 1rem 0;
          width: 100%;
          max-width: 580px;
          animation: fadeIn 0.3s ease;
        }

        .pipeline-steps-list {
          display: flex;
          flex-direction: column;
          gap: 0.65rem;
          border-left: 1px dashed var(--border-color);
          padding-left: 1.25rem;
          margin-left: 0.5rem;
        }

        .pipeline-step-item {
          display: flex;
          gap: 0.5rem;
          position: relative;
          align-items: flex-start;
        }

        .pipeline-step-status-icon {
          position: absolute;
          left: -1.65rem;
          top: 0.15rem;
          width: 12px;
          height: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .spinner-rotate {
          animation: spin 2s linear infinite;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .pipeline-step-item.pending {
          opacity: 0.4;
        }

        .pipeline-step-label {
          font-size: 0.75rem;
          font-weight: 800;
          color: var(--text-primary);
        }

        .pipeline-step-text {
          font-size: 0.7rem;
          color: var(--text-secondary);
        }

        /* Timeline styles */
        .vertical-timeline-flow {
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
          border-left: 1px dashed var(--border-color);
          padding-left: 1.25rem;
          margin-left: 4.5rem;
        }

        .timeline-node {
          position: relative;
          background: rgba(255, 255, 255, 0.01);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
          padding: 0.5rem 0.75rem;
        }

        .timeline-node-time {
          position: absolute;
          left: -5.75rem;
          width: 4.5rem;
          text-align: right;
          font-weight: 800;
          font-size: 0.725rem;
          color: var(--accent);
          font-family: 'JetBrains Mono', monospace;
          top: 0.6rem;
        }

        .timeline-node::before {
          content: '';
          position: absolute;
          left: -1.55rem;
          top: 0.8rem;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background-color: var(--accent);
          border: 1.5px solid var(--bg-app);
        }

        /* Modern Table styling */
        .modern-facts-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          font-size: 0.8rem;
          margin-top: 0.5rem;
        }

        .modern-facts-table th {
          background-color: rgba(255, 255, 255, 0.01);
          color: var(--text-secondary);
          font-weight: 700;
          padding: 0.5rem 0.75rem;
          border-bottom: 2px solid var(--border-color);
          text-transform: uppercase;
          font-size: 0.65rem;
          letter-spacing: 0.05em;
        }

        .modern-facts-table td {
          padding: 0.5rem 0.75rem;
          border-bottom: 1px solid var(--border-color);
          color: var(--text-primary);
        }

        .modern-facts-table tr:hover td {
          background-color: rgba(255, 255, 255, 0.01);
        }

        /* Follow-ups pills */
        .follow-up-pill-btn {
          background-color: rgba(255, 255, 255, 0.02);
          border: 1px solid var(--border-color);
          border-radius: 16px;
          color: var(--text-secondary);
          font-size: 0.725rem;
          padding: 0.25rem 0.65rem;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
        }

        .follow-up-pill-btn:hover {
          background-color: var(--accent-light);
          border-color: var(--accent);
          color: var(--text-primary);
          transform: translateY(-1px);
        }

        /* Compact Perplexity Cited Sources styles */
        .cited-sources-compact-row {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin: 0.5rem 0 1rem 0;
        }
        .source-chip {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          background-color: rgba(255, 255, 255, 0.02);
          border: 1px solid var(--border-color);
          border-radius: 16px;
          padding: 0.25rem 0.65rem;
          font-size: 0.725rem;
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .source-chip:hover, .source-chip.active {
          background-color: var(--accent-light);
          border-color: var(--accent);
          color: var(--text-primary);
        }
        .source-chip-index {
          font-weight: 800;
          color: var(--accent);
          font-size: 0.65rem;
          background: rgba(129, 140, 248, 0.1);
          border-radius: 50%;
          width: 14px;
          height: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .source-chip-icon {
          width: 12px;
          height: 12px;
          border-radius: 2px;
        }
        .source-chip-domain {
          font-weight: 500;
          max-width: 120px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .source-preview-panel {
          background-color: rgba(255, 255, 255, 0.01);
          border: 1px solid var(--border-color);
          border-left: 2.5px solid var(--accent);
          border-radius: var(--radius-sm);
          padding: 0.75rem 1rem;
          margin: 0.5rem 0 1rem 0;
          animation: slideDown 0.25s ease;
        }
        .source-preview-text {
          font-size: 0.725rem;
          color: var(--text-secondary);
          max-height: 150px;
          overflow-y: auto;
          white-space: pre-wrap;
          line-height: 1.45;
        }

        /* Markdown elements formatting */
        .md-p {
          font-size: 0.85rem;
          line-height: 1.6;
          color: var(--text-primary);
          margin-bottom: 0.75rem;
        }
        .md-h4 {
          font-size: 0.95rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-top: 1.25rem;
          margin-bottom: 0.5rem;
          letter-spacing: -0.01em;
        }
        .md-h3 {
          font-size: 1.05rem;
          font-weight: 700;
          color: var(--text-primary);
          margin-top: 1.5rem;
          margin-bottom: 0.5rem;
          letter-spacing: -0.01em;
        }
        .md-h2 {
          font-size: 1.2rem;
          font-weight: 800;
          color: var(--text-primary);
          margin-top: 1.75rem;
          margin-bottom: 0.75rem;
          letter-spacing: -0.02em;
        }
        .md-ul {
          margin-left: 1.25rem;
          margin-bottom: 0.75rem;
          list-style-type: disc;
        }
        .md-li {
          font-size: 0.825rem;
          line-height: 1.55;
          color: var(--text-primary);
          margin-bottom: 0.35rem;
        }
        .md-code {
          font-family: var(--font-mono);
          font-size: 0.75rem;
          background-color: rgba(255, 255, 255, 0.05);
          padding: 0.1rem 0.3rem;
          border-radius: 4px;
          color: var(--accent);
        }
        .md-space {
          height: 0.5rem;
        }

        .badge-engine {
          font-size: 0.65rem;
          font-weight: 700;
          color: var(--text-secondary);
          background-color: rgba(255, 255, 255, 0.04);
          border: 1px solid var(--border-color);
          padding: 0.15rem 0.45rem;
          border-radius: 12px;
        }
        
        .badge-confidence {
          font-size: 0.65rem;
          font-weight: 700;
          border: 1px solid;
          padding: 0.15rem 0.45rem;
          border-radius: 12px;
        }

        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @media(max-width: 768px) {
          .hide-mobile {
            display: none !important;
          }
          .vertical-timeline-flow {
            margin-left: 1.5rem;
          }
          .timeline-node-time {
            position: static;
            width: auto;
            text-align: left;
            margin-bottom: 0.25rem;
          }
          .timeline-node::before {
            left: -1.55rem;
            top: 0.6rem;
          }
        }
      `}</style>
    </div>
  );
}
