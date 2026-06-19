// src/contexts/EngineContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';

const EngineContext = createContext();

export const useEngine = () => useContext(EngineContext);

export const EngineProvider = ({ children }) => {
  // Load settings (fallback to env variables)
  const [settings, setSettings] = useState({
    llmProvider: localStorage.getItem('te_llm_provider') || 'gemini',
    geminiKey: localStorage.getItem('te_gemini_key') || import.meta.env.VITE_GEMINI_API_KEY || '',
    geminiModel: localStorage.getItem('te_gemini_model') || 'gemini-1.5-flash',
    openaiKey: localStorage.getItem('te_openai_key') || import.meta.env.VITE_OPENAI_API_KEY || '',
    openaiModel: localStorage.getItem('te_openai_model') || 'gpt-4o-mini',
    ollamaHost: localStorage.getItem('te_ollama_host') || import.meta.env.VITE_OLLAMA_HOST || 'http://localhost:11434',
    ollamaModel: localStorage.getItem('te_ollama_model') || 'llama3',
    
    searchProvider: localStorage.getItem('te_search_provider') || 'auto',
    braveKey: localStorage.getItem('te_brave_key') || import.meta.env.VITE_BRAVE_SEARCH_API_KEY || '',
    serperKey: localStorage.getItem('te_serper_key') || import.meta.env.VITE_SERPER_API_KEY || '',
    googleKey: localStorage.getItem('te_google_key') || import.meta.env.VITE_GOOGLE_CSE_API_KEY || '',
    googleCx: localStorage.getItem('te_google_cx') || import.meta.env.VITE_GOOGLE_CSE_CX || '',
    
    // 4-Layer additions
    activeSearchEngines: JSON.parse(localStorage.getItem('te_active_search_engines')) || ['google', 'bing', 'brave', 'duckduckgo'],
    scrapingMethod: localStorage.getItem('te_scraping_method') || 'readability',
    synthesisMode: localStorage.getItem('te_synthesis_mode') || 'ai',
    bingKey: localStorage.getItem('te_bing_key') || import.meta.env.VITE_BING_SEARCH_API_KEY || '',
    
    dailyLimit: parseInt(localStorage.getItem('te_daily_limit') || '50'),
  });

  const [history, setHistory] = useState([]);
  const [savedItems, setSavedItems] = useState([]);
  const [dailyUsage, setDailyUsage] = useState({ count: 0, date: '' });
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [currentResult, setCurrentResult] = useState(null);
  
  // Conversational sessions
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [activeMessages, setActiveMessages] = useState([]);
  const [searchFocus, setSearchFocus] = useState('all');
  const [searchTimeframe, setSearchTimeframe] = useState('anytime');

  // Load history, saved items, usage & sessions from LocalStorage
  useEffect(() => {
    const storedHistory = localStorage.getItem('te_history');
    if (storedHistory) setHistory(JSON.parse(storedHistory));

    const storedSaved = localStorage.getItem('te_saved');
    if (storedSaved) setSavedItems(JSON.parse(storedSaved));

    const storedSessions = localStorage.getItem('te_sessions');
    if (storedSessions) {
      const parsed = JSON.parse(storedSessions);
      setSessions(parsed);
      if (parsed.length > 0) {
        setActiveSessionId(parsed[0].id);
        setActiveMessages(parsed[0].messages || []);
        const lastAsst = [...parsed[0].messages].reverse().find(m => m.role === 'assistant' && m.results);
        if (lastAsst) setCurrentResult(lastAsst.results);
      }
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const storedUsage = localStorage.getItem('te_usage');
    if (storedUsage) {
      const parsed = JSON.parse(storedUsage);
      if (parsed.date === todayStr) {
        setDailyUsage(parsed);
      } else {
        const newUsage = { count: 0, date: todayStr };
        setDailyUsage(newUsage);
        localStorage.setItem('te_usage', JSON.stringify(newUsage));
      }
    } else {
      const newUsage = { count: 0, date: todayStr };
      setDailyUsage(newUsage);
      localStorage.setItem('te_usage', JSON.stringify(newUsage));
    }
  }, []);

  // Save Settings helper
  const saveSettings = (newSettings) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    
    localStorage.setItem('te_llm_provider', updated.llmProvider);
    localStorage.setItem('te_gemini_key', updated.geminiKey);
    localStorage.setItem('te_gemini_model', updated.geminiModel);
    localStorage.setItem('te_openai_key', updated.openaiKey);
    localStorage.setItem('te_openai_model', updated.openaiModel);
    localStorage.setItem('te_ollama_host', updated.ollamaHost);
    localStorage.setItem('te_ollama_model', updated.ollamaModel);
    
    localStorage.setItem('te_search_provider', updated.searchProvider);
    localStorage.setItem('te_brave_key', updated.braveKey);
    localStorage.setItem('te_serper_key', updated.serperKey);
    localStorage.setItem('te_google_key', updated.googleKey);
    localStorage.setItem('te_google_cx', updated.googleCx);
    
    // 4-Layer additions
    localStorage.setItem('te_active_search_engines', JSON.stringify(updated.activeSearchEngines));
    localStorage.setItem('te_scraping_method', updated.scrapingMethod);
    localStorage.setItem('te_synthesis_mode', updated.synthesisMode);
    localStorage.setItem('te_bing_key', updated.bingKey);
    
    localStorage.setItem('te_daily_limit', updated.dailyLimit.toString());
  };

  // Sessions Management
  const startNewChat = () => {
    setActiveSessionId(null);
    setActiveMessages([]);
    setCurrentResult(null);
  };

  const selectSession = (id) => {
    const sess = sessions.find(s => s.id === id);
    if (sess) {
      setActiveSessionId(id);
      setActiveMessages(sess.messages || []);
      const lastAsst = [...sess.messages].reverse().find(m => m.role === 'assistant' && m.results);
      if (lastAsst) {
        setCurrentResult(lastAsst.results);
      } else {
        setCurrentResult(null);
      }
    }
  };

  const deleteSession = (id) => {
    const updated = sessions.filter(s => s.id !== id);
    setSessions(updated);
    localStorage.setItem('te_sessions', JSON.stringify(updated));
    
    const matchedHistory = history.filter(h => h.id !== id);
    setHistory(matchedHistory);
    localStorage.setItem('te_history', JSON.stringify(matchedHistory));
    localStorage.removeItem(`te_res_${id}`);

    if (activeSessionId === id) {
      if (updated.length > 0) {
        selectSession(updated[0].id);
      } else {
        startNewChat();
      }
    }
  };

  const renameSession = (id, newTitle) => {
    const updated = sessions.map(s => s.id === id ? { ...s, title: newTitle } : s);
    setSessions(updated);
    localStorage.setItem('te_sessions', JSON.stringify(updated));

    const matchedHistory = history.map(h => h.id === id ? { ...h, query: newTitle } : h);
    setHistory(matchedHistory);
    localStorage.setItem('te_history', JSON.stringify(matchedHistory));
  };

  const togglePinSession = (id) => {
    const updated = sessions.map(s => s.id === id ? { ...s, pinned: !s.pinned } : s);
    setSessions(updated);
    localStorage.setItem('te_sessions', JSON.stringify(updated));
  };

  // Helper to score domains for validator
  const scoreDomain = (url) => {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();
      
      // High Priority
      if (host.endsWith('.gov') || host.match(/\.gov\.[a-z]{2}$/)) return { score: 10, type: 'Government' };
      if (host.endsWith('.edu') || host.match(/\.edu\.[a-z]{2}$/) || host.match(/\.ac\.[a-z]{2}$/)) return { score: 10, type: 'Academic' };
      
      // Official Docs / High Credibility
      if (host.includes('wikipedia.org')) return { score: 9, type: 'Reference (Wikipedia)' };
      if (host.startsWith('docs.') || host.startsWith('developer.') || host.includes('github.com')) return { score: 9, type: 'Official Docs' };
      
      // Major publications
      const publications = ['reuters.com', 'bloomberg.com', 'bbc.co.uk', 'bbc.com', 'nytimes.com', 'cnn.com', 'apnews.com', 'nature.com', 'science.org', 'arxiv.org'];
      if (publications.some(pub => host.includes(pub))) return { score: 8, type: 'Major Publication' };
      
      // General websites
      const spamDomains = ['expertsexchange', 'pinterest', 'ezinearticles', 'quora', 'reddit'];
      if (spamDomains.some(spam => host.includes(spam))) return { score: 4, type: 'Community Board' };
      
      return { score: 6, type: 'General Web' };
    } catch (_) {
      return { score: 3, type: 'Unverified URL' };
    }
  };

  // Generate sub-queries to expand search coverage
  const generateSubQueries = (query) => {
    const words = query.split(' ').filter(w => w.length > 3);
    const variations = [query];
    
    if (words.length > 2) {
      variations.push(words.slice(0, 3).join(' '));
      if (!query.toLowerCase().includes('docs') && !query.toLowerCase().includes('official')) {
        variations.push(`${query} documentation official`);
      }
    }
    return [...new Set(variations)].slice(0, 3);
  };

  // Local Deterministic Rule-Based Synthesis Engine (No AI)
  const executeRuleBasedSynthesis = (query, sources) => {
    const sentences = [];
    const sourceCitations = [];

    sources.forEach(source => {
      const textToParse = source.fullText || source.snippet || '';
      // Split by punctuation followed by space
      const rawSentences = textToParse.split(/(?<=[.!?])\s+/);
      rawSentences.forEach(s => {
        const clean = s.trim().replace(/\s+/g, ' ');
        if (clean.length > 25 && clean.length < 250 && !clean.toLowerCase().includes('javascript') && !clean.toLowerCase().includes('cookie') && !clean.toLowerCase().includes('css')) {
          sentences.push(clean);
          sourceCitations.push(source.index);
        }
      });
    });

    const facts = [];
    const timelineEvents = [];
    const rawTableMetrics = [];

    const numberRegex = /\b\d+(?:\.\d+)?%?\b/;
    const dateRegex = /\b(?:19|20)\d{2}\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2}(?:, \d{4})?\b/i;

    sentences.forEach((sentence, idx) => {
      const sourceIdx = sourceCitations[idx];
      const hasNumber = numberRegex.test(sentence);
      const hasDate = dateRegex.test(sentence);
      const isFactualTrigger = /\b(?:is|was|were|developed|founded|launched|announced|reached|created|holds|shows|confirms|reports|discovered)\b/i.test(sentence);

      let factScore = 0;
      if (hasNumber) factScore += 3;
      if (hasDate) factScore += 3;
      if (isFactualTrigger) factScore += 2;
      if (/[A-Z][a-z]+ [A-Z][a-z]+/.test(sentence)) factScore += 2;

      if (factScore >= 3) {
        facts.push({
          text: sentence,
          sourceIndex: sourceIdx,
          factType: hasNumber ? 'Estimate' : (hasDate ? 'Fact' : 'Opinion'),
          score: factScore
        });
      }

      // Timeline extractor
      const dateMatch = sentence.match(/\b(?:19|20)\d{2}\b/g) || sentence.match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2}(?:, \d{4})?\b/gi);
      if (dateMatch) {
        dateMatch.forEach(date => {
          timelineEvents.push({
            date: date.trim(),
            event: sentence.length > 130 ? sentence.slice(0, 130) + '...' : sentence,
            sourceIndex: sourceIdx
          });
        });
      }

      // Key-Value metric extractor
      const colonMatch = sentence.match(/([^:.!?]+)\s*:\s*([^.!?]+)/);
      if (colonMatch && colonMatch[1].trim().length < 25 && colonMatch[2].trim().length < 60) {
        rawTableMetrics.push({
          metric: colonMatch[1].trim(),
          value: colonMatch[2].trim(),
          sourceIndex: sourceIdx
        });
      }
    });

    // Deduplicate facts (Jaccard similarity check)
    const uniqueFacts = [];
    const getWordSet = (txt) => new Set(txt.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(' '));
    
    facts.sort((a, b) => b.score - a.score);
    
    facts.forEach(f => {
      const fWords = getWordSet(f.text);
      let isDuplicate = false;
      
      for (const uf of uniqueFacts) {
        const ufWords = getWordSet(uf.text);
        const intersection = new Set([...fWords].filter(w => ufWords.has(w)));
        const union = new Set([...fWords, ...ufWords]);
        const similarity = intersection.size / union.size;
        
        if (similarity > 0.45) {
          isDuplicate = true;
          break;
        }
      }
      
      if (!isDuplicate) {
        uniqueFacts.push(f);
      }
    });

    // Detect contradictions
    const contradictionsList = [];
    for (let i = 0; i < uniqueFacts.length; i++) {
      for (let j = i + 1; j < uniqueFacts.length; j++) {
        const f1 = uniqueFacts[i];
        const f2 = uniqueFacts[j];
        
        const w1 = getWordSet(f1.text);
        const w2 = getWordSet(f2.text);
        const overlap = [...w1].filter(w => w2.has(w) && w.length > 4 && !['about', 'after', 'before', 'their', 'there'].includes(w));
        
        if (overlap.length >= 2) {
          const n1 = f1.text.match(/\b\d+\b/g) || [];
          const n2 = f2.text.match(/\b\d+\b/g) || [];
          if (n1.length > 0 && n2.length > 0 && n1[0] !== n2[0]) {
            contradictionsList.push(`Sources conflict on parameters for "${overlap.slice(0, 2).join(' ')}": one reports ${n1[0]} (Source [${f1.sourceIndex}]) while another reports ${n2[0]} (Source [${f2.sourceIndex}]).`);
          }
        }
      }
    }

    // Sort Timeline chronologically
    const sortedTimeline = [];
    const seenTimeline = new Set();
    timelineEvents.forEach(e => {
      const key = e.date + e.event.slice(0, 20);
      if (!seenTimeline.has(key)) {
        seenTimeline.add(key);
        sortedTimeline.push(e);
      }
    });
    
    const parseYear = (str) => {
      const yr = str.match(/\b\d{4}\b/);
      return yr ? parseInt(yr[0]) : 9999;
    };
    sortedTimeline.sort((a, b) => parseYear(a.date) - parseYear(b.date));

    // Sort and format Tables
    const tableRows = [];
    const seenMetrics = new Set();
    rawTableMetrics.forEach(m => {
      const key = m.metric.toLowerCase();
      if (!seenMetrics.has(key) && tableRows.length < 5) {
        seenMetrics.add(key);
        tableRows.push([m.metric, m.value, `Source [${m.sourceIndex}]`]);
      }
    });

    const finalTables = [];
    if (tableRows.length > 0) {
      finalTables.push({
        title: "Extracted Factual Parameters",
        headers: ["Metric / Parameter", "Value / Details", "Reference Citation"],
        rows: tableRows
      });
    } else {
      finalTables.push({
        title: "Source Reference Breakdown",
        headers: ["Source Title", "Type", "Trust Rating", "URL Reference"],
        rows: sources.slice(0, 4).map(s => [
          `[${s.index}] ${s.title.slice(0, 28)}...`,
          s.type,
          `${s.score}/10`,
          s.url.length > 35 ? s.url.slice(0, 35) + '...' : s.url
        ])
      });
    }

    const topFacts = uniqueFacts.slice(0, 6);
    const shortAnswer = topFacts.length > 0
      ? `Rule-Based Summary: ${topFacts[0].text} [${topFacts[0].sourceIndex}]. ${topFacts[1] ? topFacts[1].text + ' [' + topFacts[1].sourceIndex + ']' : ''}`
      : "Could not deterministically extract specific numbers or facts from target web elements.";

    const detailedAnswer = "### Deterministic Evidence Summary\n\n" +
      (topFacts.length > 0 
        ? topFacts.map((f, i) => `${i + 1}. ${f.text} [${f.sourceIndex}]`).join('\n\n')
        : "No explicit facts found. Relying on aggregate snippets.") +
      "\n\n*Note: This synthesis report was compiled deterministically on your local device using TruthEngine's client-side rule-based fact comparison and deduplication algorithms (zero AI model tokens used).*";

    const avgScore = sources.reduce((sum, s) => sum + s.score, 0) / sources.length;
    const confidenceScore = Math.min(100, Math.max(30, Math.round(avgScore * 10 - (contradictionsList.length * 15))));

    const queryWords = query.split(' ').filter(w => w.length > 4).slice(0, 3);
    const followUpQuestions = [
      `Search details on ${queryWords[0] || 'the topic'} timeline?`,
      `Verify credibility of sources for ${queryWords[1] || query}?`,
      `Find latest metrics regarding ${queryWords[2] || 'this query'}?`
    ];

    return {
      shortAnswer,
      detailedAnswer,
      evidence: topFacts.map(tf => ({
        quote: tf.text,
        sourceIndex: tf.sourceIndex,
        factType: tf.factType
      })),
      confidenceScore,
      contradictions: contradictionsList.join(' \n'),
      timeline: sortedTimeline.slice(0, 6),
      tables: finalTables,
      followUpQuestions
    };
  };

  // Main search-first answering execution (with 4-Layer Query Router integration!)
  const executeSearch = async (query) => {
    if (dailyUsage.count >= settings.dailyLimit) {
      alert("Daily query limit reached! You can increase this in Settings.");
      return;
    }

    setLoading(true);
    setCurrentResult(null);

    // Determine current activeSessionId or create a new one
    let currentSessId = activeSessionId;
    let isNewSess = false;
    if (!currentSessId) {
      currentSessId = 'sess_' + Date.now();
      isNewSess = true;
    }

    const userMessageId = 'msg_user_' + Date.now();
    const assistantMessageId = 'msg_asst_loading';
    
    const newUserMsg = { id: userMessageId, role: 'user', content: query };
    const newAsstLoadingMsg = { 
      id: assistantMessageId, 
      role: 'assistant', 
      loading: true, 
      statusText: 'Analyzing query routing...',
      trace: [
        { id: 'routing', label: 'Query Routing', status: 'active', text: 'Analyzing query keywords' },
        { id: 'search', label: 'Layer 1: Search APIs', status: 'pending', text: 'Aggregating search engines' },
        { id: 'scrape', label: 'Layer 2: Scraping & Readability', status: 'pending', text: 'Crawling page content' },
        { id: 'compare', label: 'Layer 3: Comparison & Deduplication', status: 'pending', text: 'Extracting facts & checking conflicts' },
        { id: 'synthesis', label: 'Layer 4: Report Synthesis', status: 'pending', text: 'Composing final report' }
      ] 
    };

    let initialMessages = [];
    if (isNewSess) {
      initialMessages = [newUserMsg, newAsstLoadingMsg];
      setActiveMessages(initialMessages);
      setActiveSessionId(currentSessId);
    } else {
      setActiveMessages(prev => {
        initialMessages = [...prev, newUserMsg, newAsstLoadingMsg];
        return initialMessages;
      });
    }

    const updateTraceStep = (stepId, status, textDetail) => {
      setStatusText(textDetail);
      setActiveMessages(prev => prev.map(m => {
        if (m.id === assistantMessageId) {
          const updatedTrace = m.trace.map(t => {
            if (t.id === stepId) {
              return { ...t, status, text: textDetail || t.text };
            }
            const currentIndex = m.trace.findIndex(x => x.id === stepId);
            const thisIndex = m.trace.findIndex(x => x.id === t.id);
            if (status === 'active' && thisIndex < currentIndex && t.status !== 'done') {
              return { ...t, status: 'done' };
            }
            return t;
          });
          return { ...m, trace: updatedTrace, statusText: textDetail || m.statusText };
        }
        return m;
      }));
    };

    const saveResultToSession = (finalResult) => {
      setCurrentResult(finalResult);

      const updatedMessages = initialMessages.map(m => m.id === assistantMessageId ? { 
        id: finalResult.id, 
        role: 'assistant', 
        results: finalResult,
        loading: false 
      } : m);
      
      setActiveMessages(updatedMessages);

      let updatedSessions = [];
      if (isNewSess) {
        const newSession = {
          id: currentSessId,
          title: query.slice(0, 30) + (query.length > 30 ? '...' : ''),
          messages: updatedMessages,
          pinned: false,
          timestamp: new Date().toISOString()
        };
        updatedSessions = [newSession, ...sessions];
      } else {
        updatedSessions = sessions.map(s => s.id === currentSessId ? {
          ...s,
          messages: updatedMessages,
          timestamp: new Date().toISOString()
        } : s);
      }
      setSessions(updatedSessions);
      localStorage.setItem('te_sessions', JSON.stringify(updatedSessions));

      const newHistory = [
        { id: currentSessId, query: query, timestamp: new Date().toISOString() },
        ...history.filter(h => h.id !== currentSessId).slice(0, 49)
      ];
      setHistory(newHistory);
      localStorage.setItem('te_history', JSON.stringify(newHistory));
      localStorage.setItem(`te_res_${currentSessId}`, JSON.stringify(finalResult));

      const newUsage = { ...dailyUsage, count: dailyUsage.count + 1 };
      setDailyUsage(newUsage);
      localStorage.setItem('te_usage', JSON.stringify(newUsage));
    };

    // --- LAYER 3: LOCAL CACHE CHECK ---
    const normQ = query.toLowerCase().trim();
    const cachedItem = history.find(h => h.query.toLowerCase().trim() === normQ);
    if (cachedItem) {
      updateTraceStep('routing', 'done', 'Routed: Found matching query in Local Cache (Layer 3)');
      const cachedData = localStorage.getItem(`te_res_${cachedItem.id}`);
      if (cachedData) {
        setTimeout(() => {
          const finalResult = JSON.parse(cachedData);
          finalResult.timestamp = new Date().toISOString();
          finalResult.routedEngine = (finalResult.routedEngine || 'Search Aggregator') + ' (Local Cache)';
          saveResultToSession(finalResult);
          setLoading(false);
        }, 800);
        return;
      }
    }

    // --- QUERY ROUTER PRINCIPLE ---
    const lowerQuery = query.toLowerCase().trim().replace(/[?.]/g, '');

    // 1. Math Router (Calculator)
    const mathRegex = /^\s*[\d\s+\-*/()^.]+\s*$/;
    const hasMathOperators = /[\+\-\*\/]/.test(query);
    if (mathRegex.test(query) && hasMathOperators) {
      updateTraceStep('routing', 'done', 'Routed: Local Device Calculator (No AI)...');
      setTimeout(() => {
        try {
          const sanitized = query.replace(/[^0-9+\-*/().]/g, '');
          const calcResult = new Function(`return (${sanitized})`)();
          
          const finalResult = {
            id: 'res_' + Date.now(),
            query,
            shortAnswer: `Calculated locally: ${calcResult}`,
            detailedAnswer: `Parsed and computed locally on your device via DSIP Calculator Engine.\n\nMathematical Expression: \`${query}\` \nCalculated Value: **${calcResult}**\n\nNo search engine requests or AI model inference were required for this query, keeping operation 100% free and client-side.`,
            evidence: [
              { quote: `${query} = ${calcResult}`, sourceIndex: 1, factType: 'Fact' }
            ],
            confidenceScore: 100,
            contradictions: '',
            failsafeTriggered: false,
            sources: [{ index: 1, title: 'Local Device Calculator', url: 'local://calculator', score: 10, type: 'Rules Engine', snippet: 'DSIP Client-side calculator evaluation.' }],
            timestamp: new Date().toISOString(),
            routedEngine: 'Calculator',
            timeline: [],
            tables: [],
            followUpQuestions: [
              `Double the value of ${calcResult}?`,
              `What is square root of ${calcResult}?`,
              `Calculate ${calcResult} * 10?`
            ]
          };
          saveResultToSession(finalResult);
          setLoading(false);
        } catch (e) {
          executeFallbackSearchPipeline(query, currentSessId, initialMessages, assistantMessageId, updateTraceStep, saveResultToSession);
        }
      }, 500);
      return;
    }

    // 2. Date & Clock Info Router
    const dateQueries = ['what is the date', 'today date', 'current date', 'whats today date', 'what day is it today', 'date today', 'what is the date today'];
    const timeQueries = ['what is the time', 'current time', 'what time is it', 'time now'];

    if (dateQueries.some(q => lowerQuery.includes(q)) || timeQueries.some(q => lowerQuery.includes(q))) {
      updateTraceStep('routing', 'done', 'Routed: Local Device Clock (No AI)...');
      setTimeout(() => {
        const curDateStr = new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        const curTimeStr = new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        const finalResult = {
          id: 'res_' + Date.now(),
          query,
          shortAnswer: `Local clock: Today is ${curDateStr}, time is ${curTimeStr}.`,
          detailedAnswer: `Computed locally using your system parameters.\n\nDate: **${curDateStr}**\nTime: **${curTimeStr}**\nLocal Timezone: **${Intl.DateTimeFormat().resolvedOptions().timeZone}**\n\nNo search API or AI keys were used, executing the ultimate principle of zero-server processing.`,
          evidence: [
            { quote: `Local clock date is ${curDateStr}, time is ${curTimeStr}`, sourceIndex: 1, factType: 'Fact' }
          ],
          confidenceScore: 100,
          contradictions: '',
          failsafeTriggered: false,
          sources: [{ index: 1, title: 'Device System Clock', url: 'local://clock', score: 10, type: 'Local Cache', snippet: 'Device native date and time parameters.' }],
          timestamp: new Date().toISOString(),
          routedEngine: 'System Clock',
          timeline: [],
          tables: [],
          followUpQuestions: [
            "What timezone is set on my device?",
            "What day of the week is it?",
            "What is the date in UTC?"
          ]
        };
        saveResultToSession(finalResult);
        setLoading(false);
      }, 500);
      return;
    }

    // Default: Route to Search + LLM pipeline
    executeFallbackSearchPipeline(query, currentSessId, initialMessages, assistantMessageId, updateTraceStep, saveResultToSession);
  };

  const cleanSearchQuery = (q) => {
    return q
      .replace(/^\s*(?:what\s+is\s+a|what\s+is|who\s+is|whats|what's|define|lookup|search\s+for|tell\s+me\s+about)\s+/i, '')
      .trim();
  };

  const executeFallbackSearchPipeline = async (query, currentSessId, initialMessages, assistantMessageId, updateTraceStep, saveResultToSession) => {
    const cleanedQuery = cleanSearchQuery(query);
    let formattedQuery = cleanedQuery;
    let routedEngine = settings.synthesisMode === 'rule-based' ? 'Rule-Based Engine' : 'AI Engine';
    
    if (searchFocus === 'academic') {
      formattedQuery = `${cleanedQuery} site:edu OR site:ac.uk OR site:arxiv.org`;
      routedEngine += ' (Academic)';
    } else if (searchFocus === 'government') {
      formattedQuery = `${cleanedQuery} site:gov`;
      routedEngine += ' (Gov)';
    } else if (searchFocus === 'news') {
      formattedQuery = `${cleanedQuery} site:reuters.com OR site:apnews.com OR site:bloomberg.com OR site:bbc.com`;
      routedEngine += ' (News)';
    } else if (searchFocus === 'docs') {
      formattedQuery = `${cleanedQuery} site:docs.microsoft.com OR site:developer.apple.com OR site:github.com OR site:docs.oracle.com`;
      routedEngine += ' (Official Docs)';
    }

    try {
      // 1. Fetch search results (Search Aggregator - Layer 1)
      updateTraceStep('search', 'active', 'Aggregating results from active search engines...');
      let rawResults = [];
      
      const queries = generateSubQueries(formattedQuery);
      const searchPromises = queries.map(async (q) => {
        const headers = {};
        if (settings.braveKey) headers['X-Brave-Key'] = settings.braveKey;
        if (settings.serperKey) headers['X-Serper-Key'] = settings.serperKey;
        if (settings.googleKey) headers['X-Google-Key'] = settings.googleKey;
        if (settings.googleCx) headers['X-Google-Cx'] = settings.googleCx;
        if (settings.bingKey) headers['X-Bing-Key'] = settings.bingKey;

        // Pass active list of search engines
        const providerParam = `&provider=${settings.activeSearchEngines.join(',')}`;
        const timeframeParam = searchTimeframe !== 'anytime' ? `&timeframe=${searchTimeframe}` : '';
        
        try {
          const res = await fetch(`/api/search?q=${encodeURIComponent(q)}${providerParam}${timeframeParam}`, { headers });
          if (res.ok) {
            const data = await res.json();
            return data.results || [];
          }
        } catch (err) {
          console.error(`Search error for "${q}":`, err);
        }
        return [];
      });

      const searchOutputs = await Promise.all(searchPromises);
      rawResults = searchOutputs.flat();

      const uniqueResults = [];
      const seenUrls = new Set();
      for (const item of rawResults) {
        if (!seenUrls.has(item.url)) {
          seenUrls.add(item.url);
          uniqueResults.push(item);
        }
      }

      if (uniqueResults.length === 0) {
        throw new Error("No search results returned from aggregation.");
      }

      updateTraceStep('search', 'done', `Found ${uniqueResults.length} references from Google/Bing/Brave/DDG`);

      // 2. Source Collector & Validator (Scoring)
      updateTraceStep('scrape', 'active', 'Prioritizing source credibility score metrics...');
      const scoredSources = uniqueResults.map(item => {
        const { score, type } = scoreDomain(item.url);
        return {
          ...item,
          score,
          type
        };
      });

      scoredSources.sort((a, b) => b.score - a.score);
      const targetSources = scoredSources.slice(0, 4); // Limit to top 4 for performance

      // 3. Evidence Scraping (Crawling top sources concurrently - Layer 2)
      updateTraceStep('scrape', 'active', `Scraping top ${targetSources.length} pages via ${settings.scrapingMethod}...`);
      const scrapePromises = targetSources.map(async (source) => {
        try {
          const res = await fetch(`/api/scrape?url=${encodeURIComponent(source.url)}&engine=${settings.scrapingMethod}`);
          if (res.ok) {
            const data = await res.json();
            // Verify we did not get a scrape failure message, otherwise fallback to snippet
            if (data.text && !data.text.startsWith('[Scrape failed') && !data.text.includes('Failed to fetch page content')) {
              return {
                ...source,
                fullText: data.text
              };
            }
          }
        } catch (e) {
          console.error("Scraping failed for: " + source.url, e);
        }
        return {
          ...source,
          fullText: source.snippet
        };
      });

      const verifiedSources = await Promise.all(scrapePromises);
      updateTraceStep('scrape', 'done', `Extracted content body from ${targetSources.length} references (Ad/nav blocks removed)`);

      // 4. Synthesis Stage
      updateTraceStep('compare', 'active', 'Extracting facts, comparing claims, and compiling structured report...');

      // Auto-fallback check: If user selected AI but hasn't configured key, run Rule-Based Synthesis automatically!
      let useRuleBased = settings.synthesisMode === 'rule-based';
      let synthesisLogText = 'Local rule-based synthesis report generated';
      let synthesisEngineName = 'Rule-Based Engine';

      if (settings.synthesisMode === 'ai') {
        const hasGeminiKey = !!settings.geminiKey;
        const hasOpenaiKey = !!settings.openaiKey;
        if (settings.llmProvider === 'gemini' && !hasGeminiKey) {
          useRuleBased = true;
          synthesisLogText = 'Local rule-based synthesis applied (Gemini key missing)';
          synthesisEngineName = 'Rule-Based Engine (Zero-Key Mode)';
        } else if (settings.llmProvider === 'openai' && !hasOpenaiKey) {
          useRuleBased = true;
          synthesisLogText = 'Local rule-based synthesis applied (OpenAI key missing)';
          synthesisEngineName = 'Rule-Based Engine (Zero-Key Mode)';
        }
      }

      if (useRuleBased) {
        // Run local rule-based synthesis
        const ruleResult = executeRuleBasedSynthesis(query, verifiedSources.map((s, i) => ({ ...s, index: i + 1 })));
        
        const finalResult = {
          id: currentSessId,
          query,
          shortAnswer: ruleResult.shortAnswer,
          detailedAnswer: ruleResult.detailedAnswer,
          evidence: ruleResult.evidence,
          confidenceScore: ruleResult.confidenceScore,
          contradictions: ruleResult.contradictions,
          failsafeTriggered: ruleResult.evidence.length === 0,
          sources: verifiedSources.map((s, idx) => ({
            index: idx + 1,
            title: s.title,
            url: s.url,
            score: s.score,
            type: s.type,
            snippet: s.snippet
          })),
          timestamp: new Date().toISOString(),
          routedEngine: synthesisEngineName,
          timeline: ruleResult.timeline,
          tables: ruleResult.tables,
          followUpQuestions: ruleResult.followUpQuestions
        };

        updateTraceStep('synthesis', 'done', synthesisLogText);
        saveResultToSession(finalResult);
      } else {
        // Run AI synthesis (Gemini/OpenAI/Ollama)
        const searchContextText = verifiedSources.map((source, index) => {
          return `[Source ${index + 1}] Title: ${source.title}\nURL: ${source.url}\nType: ${source.type}\nScore: ${source.score}/10\nContent:\n${source.fullText}\n---\n`;
        }).join('\n');

        const systemPrompt = `You are a Search-First Knowledge Composer. Your objective is to answer the User's query using EXCLUSIVELY the provided verified Search Sources.

CORE CONSTRAINTS & RULES:
1. NEVER answer from your own pre-trained memory. Do not invent details.
2. If the search sources do not contain sufficient evidence to answer the query, or if the source content is completely weak, you MUST set "failsafeTriggered": true and return "Insufficient reliable evidence available." in shortAnswer.
3. Every factual statement in the detailedAnswer MUST end with a source citation referencing the sources provided, e.g. [1] or [2] etc.
4. Distinguish facts, opinions, estimates, and speculation in the evidence array.
5. Assess whether sources contradict or disagree. If they do, describe the disagreement in the "contradictions" field.
6. Calculate a confidence score (integer 0-100) reflecting source trust levels.
7. Create a chronological "timeline" listing dates/years and description of key events found in context.
8. Create a list of "tables" organizing spec comparisons or numerical data metrics.

OUTPUT FORMAT:
You MUST respond with a single, valid JSON object. Do not include markdown wraps like \`\`\`json. The JSON structure MUST be:
{
  "shortAnswer": "Direct, clear short answer summarizing the result.",
  "detailedAnswer": "A thorough explanation citing sources using bracketed numbers [1], [2] at the end of statements.",
  "evidence": [
    {
      "quote": "Exact sentence or snippet from source confirming a statement.",
      "sourceIndex": 1,
      "factType": "Fact | Opinion | Estimate | Speculation"
    }
  ],
  "confidenceScore": 85,
  "contradictions": "Describe any conflicting reports or disagreement. Leave empty if sources agree.",
  "failsafeTriggered": false,
  "timeline": [
    {
      "date": "Specific Date/Year",
      "event": "Factual event description associated with that date/year."
    }
  ],
  "tables": [
    {
      "title": "A relevant title for this data table",
      "headers": ["Header 1", "Header 2"],
      "rows": [
        ["Row 1 Col 1", "Row 1 Col 2"]
      ]
    }
  ],
  "followUpQuestions": [
    "A relevant follow-up query 1",
    "A relevant follow-up query 2",
    "A relevant follow-up query 3"
  ]
}`;

        const userPrompt = `User Query: ${query}\n\nSearch Context:\n${searchContextText}`;
        let responseJson = null;
        
        if (settings.llmProvider === 'gemini') {
          if (!settings.geminiKey) throw new Error("Gemini API key is not configured in Settings.");
          
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${settings.geminiModel}:generateContent?key=${settings.geminiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
              generationConfig: { 
                responseMimeType: 'application/json',
                temperature: 0.1 
              }
            })
          });

          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(`Gemini API error: ${errData.error?.message || res.statusText}`);
          }
          
          const data = await res.json();
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          responseJson = JSON.parse(rawText.trim());

        } else if (settings.llmProvider === 'openai') {
          if (!settings.openaiKey) throw new Error("OpenAI API key is not configured in Settings.");

          const res = await fetch(`https://api.openai.com/v1/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${settings.openaiKey}`
            },
            body: JSON.stringify({
              model: settings.openaiModel,
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
              ],
              response_format: { type: 'json_object' },
              temperature: 0.1
            })
          });

          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(`OpenAI API error: ${errData.error?.message || res.statusText}`);
          }

          const data = await res.json();
          const rawText = data.choices?.[0]?.message?.content;
          responseJson = JSON.parse(rawText.trim());

        } else if (settings.llmProvider === 'ollama') {
          const res = await fetch(`${settings.ollamaHost}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: settings.ollamaModel,
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
              ],
              format: 'json',
              stream: false,
              options: { temperature: 0.1 }
            })
          });

          if (!res.ok) throw new Error(`Ollama host error: ${res.statusText}`);

          const data = await res.json();
          responseJson = JSON.parse(data.message.content.trim());
        } else {
          throw new Error("Invalid LLM provider configured.");
        }

        const finalResult = {
          id: currentSessId,
          query,
          shortAnswer: responseJson.shortAnswer,
          detailedAnswer: responseJson.detailedAnswer,
          evidence: responseJson.evidence || [],
          confidenceScore: responseJson.confidenceScore,
          contradictions: responseJson.contradictions || '',
          failsafeTriggered: responseJson.failsafeTriggered || false,
          sources: verifiedSources.map((s, idx) => ({
            index: idx + 1,
            title: s.title,
            url: s.url,
            score: s.score,
            type: s.type,
            snippet: s.snippet
          })),
          timestamp: new Date().toISOString(),
          routedEngine: 'AI Engine (' + settings.llmProvider.toUpperCase() + ')',
          timeline: responseJson.timeline || [],
          tables: responseJson.tables || [],
          followUpQuestions: responseJson.followUpQuestions || [
            `Learn more about ${query}?`,
            `Explore specific details on ${query}?`,
            `Related timeline of ${query}?`
          ]
        };

        updateTraceStep('synthesis', 'done', 'AI synthesis report successfully composed');
        saveResultToSession(finalResult);
      }

    } catch (error) {
      console.error("Execution Error:", error);
      setActiveMessages(prev => prev.map(m => m.id === assistantMessageId ? { 
        id: 'msg_error_' + Date.now(), 
        role: 'assistant', 
        error: true, 
        errorMessage: error.message,
        loading: false 
      } : m));
    } finally {
      setLoading(false);
      setStatusText('');
    }
  };

  const toggleSaveResult = (result) => {
    if (!result) return;
    const exists = savedItems.find(item => item.id === result.id);
    let newSaved = [];
    if (exists) {
      newSaved = savedItems.filter(item => item.id !== result.id);
    } else {
      newSaved = [...savedItems, { id: result.id, query: result.query, timestamp: new Date().toISOString() }];
    }
    setSavedItems(newSaved);
    localStorage.setItem('te_saved', JSON.stringify(newSaved));
  };

  const clearHistory = () => {
    history.forEach(item => localStorage.removeItem(`te_res_${item.id}`));
    setHistory([]);
    localStorage.removeItem('te_history');
    setSessions([]);
    localStorage.removeItem('te_sessions');
    startNewChat();
  };

  return (
    <EngineContext.Provider value={{
      settings,
      saveSettings,
      history,
      savedItems,
      dailyUsage,
      loading,
      statusText,
      currentResult,
      
      // Sessions
      sessions,
      activeSessionId,
      activeMessages,
      searchFocus,
      setSearchFocus,
      searchTimeframe,
      setSearchTimeframe,
      
      executeSearch,
      selectSession,
      deleteSession,
      renameSession,
      togglePinSession,
      toggleSaveResult,
      clearHistory,
      startNewChat
    }}>
      {children}
    </EngineContext.Provider>
  );
};
