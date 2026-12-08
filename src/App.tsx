import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase, Copy, Database, FileText, Folder, FolderOpen, FolderPlus,
  GitBranch, GitCompare, Grid3X3, HardDrive, LayoutList, Menu, Pencil,
  Plus, Share2, Trash2, X
} from 'lucide-react';
import { ActiveTab, AppState, Interaction, MessagesNote, Mission, Party } from './types/confroman';
import { createDefaultState, formatDateCM, PARTY_PALETTE, uid } from './data/defaultMission';
import { analyzeInteraction, getDoubt, getPositioningPref } from './engine/dramaTheory';
import { exportSQLiteBytes, importSQLiteBytes, initSQLiteEngine, syncStateToSQLite } from './db/sqlite';
import { downloadBlob, linkConfromanFolder, sanitizeFilename, saveToConfromanFolder } from './db/folderSync';
import { OptionsBoard } from './components/OptionsBoard';
import { DilemmasView } from './components/DilemmasView';
import { ReportView } from './components/ReportView';

const STORAGE_KEY = 'confroman_react_state_v1';

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.missions?.length) return parsed;
      }
    } catch {}
    return createDefaultState();
  });

  const [sqliteReady, setSqliteReady] = useState(false);
  const [dirHandle, setDirHandle] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' | 'info' } | null>(null);
  const [modal, setModal] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const notify = (msg: string, type: 'ok' | 'err' | 'info' = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => {
    initSQLiteEngine().then((ok) => {
      setSqliteReady(ok);
      if (ok) syncStateToSQLite(state);
    });
  }, []);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
    if (sqliteReady) syncStateToSQLite(state);
  }, [state, sqliteReady]);

  const mission = useMemo(
    () => state.missions.find((m) => m.id === state.selectedMissionId) || state.missions[0],
    [state]
  );

  const inter = useMemo(
    () => mission?.interactions.find((i) => i.id === state.selectedInteractionId) || mission?.interactions[0],
    [mission, state.selectedInteractionId]
  );

  const analysis = useMemo(() => (inter ? analyzeInteraction(inter) : null), [inter]);

  const updateCurrentInter = (updater: (it: Interaction) => Interaction) => {
    if (!mission || !inter) return;
    setState((prev) => ({
      ...prev,
      missions: prev.missions.map((m) =>
        m.id !== mission.id
          ? m
          : { ...m, interactions: m.interactions.map((it) => (it.id === inter.id ? updater(it) : it)) }
      )
    }));
  };

  // Board Cell Mutations
  const cycleVal = (v: 'yes' | 'no' | 'any' | undefined) => (v === 'yes' ? 'no' : v === 'no' ? 'any' : 'yes');

  const handleCyclePos = (partyId: string, optId: string) => {
    updateCurrentInter((it) => ({
      ...it,
      positions: {
        ...it.positions,
        [partyId]: { ...(it.positions[partyId] || {}), [optId]: cycleVal(it.positions[partyId]?.[optId]) }
      }
    }));
  };

  const handleCycleStated = (optId: string) => {
    updateCurrentInter((it) => ({
      ...it,
      statedIntentions: { ...it.statedIntentions, [optId]: cycleVal(it.statedIntentions[optId]) }
    }));
  };

  const handleCyclePresent = (optId: string) => {
    updateCurrentInter((it) => ({
      ...it,
      presentIntentions: { ...it.presentIntentions, [optId]: cycleVal(it.presentIntentions[optId]) }
    }));
  };

  const handleTogglePref = (partyId: string, targetId: string) => {
    const k = `${partyId}:${targetId}`;
    updateCurrentInter((it) => ({
      ...it,
      preferences: { ...it.preferences, [k]: it.preferences[k] === 'prefer_t' ? 'prefer_pos' : 'prefer_t' }
    }));
  };

  const handleDuplicateInteraction = (missionId: string, interId: string) => {
    const m = state.missions.find((x) => x.id === missionId);
    const orig = m?.interactions.find((x) => x.id === interId);
    if (!m || !orig) return;
    const copy: Interaction = JSON.parse(JSON.stringify(orig));
    copy.id = uid('i');
    copy.name = `${orig.name} (Copy)`;
    copy.createdAt = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      selectedMissionId: m.id,
      selectedInteractionId: copy.id,
      missions: prev.missions.map((x) => (x.id === m.id ? { ...x, interactions: [...x.interactions, copy] } : x))
    }));
    notify(`Duplicated "${orig.name}"`);
  };

  // Persistence Actions
  const handleLinkFolder = async () => {
    try {
      const h = await linkConfromanFolder();
      if (!h) {
        notify('Direct folder linking requires Chrome/Edge desktop. Use Save .sqlite instead.', 'info');
        return;
      }
      setDirHandle(h);
      notify(`Linked "${h.name}/Confroman" folder`);
    } catch (e: any) {
      if (e?.name !== 'AbortError') notify('Folder linking cancelled or unavailable.', 'info');
    }
  };

  const handleSaveSQLite = async () => {
    const base = sanitizeFilename(mission?.name || 'confroman');
    const bytes = exportSQLiteBytes(state);
    if (bytes) {
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/x-sqlite3' });
      const fname = `${base}.sqlite`;
      if (await saveToConfromanFolder(dirHandle, fname, blob)) {
        notify(`Saved ${fname} into Confroman folder!`);
      } else {
        downloadBlob(blob, fname);
        notify(`Downloaded SQLite database (${fname})`);
      }
    } else {
      await handleShareMission();
    }
  };

  const handleShareMission = async () => {
    if (!mission) return;
    const blob = new Blob([JSON.stringify({ format: 'confroman-mission-v1', exportedAt: new Date().toISOString(), mission }, null, 2)], { type: 'application/json' });
    const fname = `${sanitizeFilename(mission.name)}.confroman.json`;
    if (await saveToConfromanFolder(dirHandle, fname, blob)) {
      notify(`Saved ${fname} into Confroman folder!`);
    } else {
      downloadBlob(blob, fname);
      notify(`Exported shareable mission (${fname})`);
    }
  };

  const handleLoadFile = async (file: File) => {
    try {
      if (file.name.endsWith('.sqlite') || file.name.endsWith('.db')) {
        const buf = await file.arrayBuffer();
        const next = importSQLiteBytes(new Uint8Array(buf), state);
        setState(next);
        notify(`Loaded SQLite database "${file.name}"`);
      } else {
        const data = JSON.parse(await file.text());
        if (data.mission) {
          const imp: Mission = { ...data.mission, id: uid('m') };
          setState((prev) => ({
            ...prev,
            missions: [...prev.missions, imp],
            selectedMissionId: imp.id,
            selectedInteractionId: imp.interactions[0]?.id || '',
            activeTab: 'board'
          }));
          notify(`Imported mission "${imp.name}"`);
        }
      }
    } catch (e: any) {
      notify('Load failed: ' + (e?.message || 'Invalid file'), 'err');
    }
  };

  const tabs: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'manager', label: 'View of Manager', icon: <LayoutList className="w-3.5 h-3.5" /> },
    { id: 'mission', label: 'Mission & Scenarios', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { id: 'board', label: 'Options Board', icon: <Grid3X3 className="w-3.5 h-3.5" /> },
    { id: 'dilemmas', label: 'Dilemmas & Tug of War', icon: <GitCompare className="w-3.5 h-3.5" /> },
    { id: 'report', label: 'Report & PDF', icon: <FileText className="w-3.5 h-3.5" /> }
  ];

  return (
    <div className="h-screen flex flex-col overflow-hidden text-sm">
      {/* Top Toolbar */}
      <header className="bg-gradient-to-r from-brand-navy via-brand-surface to-brand-navy text-white border-b border-brand-border/80 px-3.5 py-2 flex items-center justify-between gap-2 flex-wrap shrink-0 shadow-sm no-print">
        <div className="flex items-center gap-2.5">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden p-1.5 rounded hover:bg-brand-elevated text-slate-300">
            <Menu className="w-4 h-4" />
          </button>
          <img
            src="/icons/icon-192.png"
            alt="Confroman Logo"
            className="w-8 h-8 rounded-lg object-cover ring-1 ring-brand-border shadow-md shrink-0"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-white">Confroman</span>
              <span className="w-1.5 h-1.5 rotate-45 bg-brand-gold inline-block shadow-[0_0_6px_#F6B137]" />
            </div>
            <span className="hidden sm:block text-[11px] text-brand-sky/85 leading-tight">React PWA · by ariemay.com - For MBA study purpose</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button onClick={() => setModal({ type: 'mission', item: null })} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-gradient-to-r from-brand-cobalt to-brand-teal hover:brightness-110 text-white text-xs font-semibold shadow-sm transition">
            <FolderPlus className="w-3.5 h-3.5 text-brand-goldLight" /> <span className="hidden sm:inline">New Mission</span>
          </button>
          <button onClick={handleLinkFolder} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-brand-surface/90 hover:bg-brand-elevated border border-brand-border text-xs font-medium text-slate-100 transition">
            <HardDrive className="w-3.5 h-3.5 text-brand-gold" />
            <span className="hidden md:inline">{dirHandle ? `Linked: ${dirHandle.name}/Confroman` : 'Link "Confroman" Folder'}</span>
          </button>
          <button onClick={handleSaveSQLite} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-brand-surface/90 hover:bg-brand-elevated border border-brand-border text-xs font-medium text-slate-100 transition">
            <Database className="w-3.5 h-3.5 text-brand-mint" /> <span className="hidden sm:inline">Save .sqlite</span>
          </button>
          <button onClick={handleShareMission} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-brand-surface/90 hover:bg-brand-elevated border border-brand-border text-xs font-medium text-slate-100 transition">
            <Share2 className="w-3.5 h-3.5 text-brand-sky" /> <span className="hidden md:inline">Share Mission</span>
          </button>
          <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-brand-surface/90 hover:bg-brand-elevated border border-brand-border text-xs font-medium text-slate-100 transition">
            <FolderOpen className="w-3.5 h-3.5 text-brand-goldLight" /> <span className="hidden sm:inline">Load</span>
          </button>
          <input ref={fileInputRef} type="file" accept=".sqlite,.db,.json,.confroman" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleLoadFile(e.target.files[0]); e.target.value = ''; }} />
          <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-navy/80 border border-brand-border text-[11px] text-slate-200">
            <span className={`w-2 h-2 rotate-45 ${sqliteReady ? 'bg-brand-mint shadow-[0_0_6px_#2DD4BF]' : 'bg-brand-gold'}`} />
            <span>{sqliteReady ? 'SQLite WASM Ready' : 'Local Mode'}</span>
          </div>
        </div>
      </header>

      {/* Main Split */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Sidebar */}
        <aside className={`w-64 bg-brand-deep text-slate-200 border-r border-brand-border/80 flex flex-col shrink-0 overflow-y-auto no-print absolute lg:static inset-y-0 left-0 z-30 transform transition-transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
          <div className="p-3 border-b border-brand-border/60">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-brand-sky/75">Active Windows</h2>
              <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-0.5 text-xs">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => { setState((s) => ({ ...s, activeTab: t.id })); setSidebarOpen(false); }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md flex items-center gap-2 truncate transition ${
                    state.activeTab === t.id
                      ? 'bg-gradient-to-r from-brand-cobalt to-brand-cobalt/80 text-white font-semibold shadow-sm ring-1 ring-brand-sky/30'
                      : 'text-slate-300 hover:bg-brand-surface hover:text-white'
                  }`}
                >
                  <span className={state.activeTab === t.id ? 'text-brand-goldLight' : 'text-brand-sky/80'}>{t.icon}</span> <span className="truncate">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 flex-1 overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-brand-sky/75">Missions Explorer</h2>
              <button onClick={() => setModal({ type: 'mission', item: null })} className="text-brand-mint hover:bg-brand-surface p-1 rounded transition" title="New Mission"><Plus className="w-3.5 h-3.5" /></button>
            </div>
            <div className="space-y-1.5 text-xs">
              {state.missions.map((m) => (
                <div key={m.id}>
                  <div
                    onClick={() => setState((s) => ({ ...s, selectedMissionId: m.id, selectedInteractionId: m.interactions[0]?.id || '', activeTab: 'mission' }))}
                    className={`flex items-center justify-between px-2 py-1.5 rounded-md cursor-pointer transition ${
                      m.id === state.selectedMissionId ? 'bg-brand-surface font-semibold text-white ring-1 ring-brand-border' : 'text-slate-300 hover:bg-brand-surface/60'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate"><Folder className="w-3.5 h-3.5 text-brand-gold shrink-0" /> <span className="truncate">{m.name}</span></div>
                    <button onClick={(e) => { e.stopPropagation(); setModal({ type: 'interaction', missionId: m.id, item: null }); }} className="p-0.5 rounded hover:bg-brand-elevated text-slate-300" title="New Interaction"><Plus className="w-3 h-3" /></button>
                  </div>
                  <div className="mt-0.5 space-y-0.5">
                    {m.interactions.map((it) => (
                      <div
                        key={it.id}
                        onClick={() => setState((s) => ({ ...s, selectedMissionId: m.id, selectedInteractionId: it.id, activeTab: 'board' }))}
                        className={`group flex items-center justify-between pl-5 pr-1.5 py-1 rounded-md cursor-pointer transition ${
                          m.id === state.selectedMissionId && it.id === state.selectedInteractionId
                            ? 'bg-brand-teal/20 text-brand-mint font-medium ring-1 ring-brand-teal/40'
                            : 'text-slate-400 hover:bg-brand-surface/50 hover:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 truncate"><GitBranch className="w-3 h-3 text-brand-teal shrink-0" /> <span className="truncate">{it.name}</span></div>
                        <button onClick={(e) => { e.stopPropagation(); handleDuplicateInteraction(m.id, it.id); }} className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-brand-elevated text-slate-200" title="Duplicate">
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Workspace */}
        <main className="flex-1 flex flex-col min-w-0 bg-white overflow-hidden">
          <div className="bg-[#E8EFF8] border-b border-slate-300/80 px-3 pt-2 flex items-center justify-between gap-2 shrink-0 overflow-x-auto no-print">
            <div className="flex items-center gap-1">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setState((s) => ({ ...s, activeTab: t.id }))}
                  className={`px-3 py-1.5 rounded-t-md text-xs flex items-center gap-1.5 border border-b-0 transition ${
                    state.activeTab === t.id
                      ? 'bg-[#F3F6FB] text-brand-cobalt border-slate-300/90 border-t-2 border-t-brand-cobalt font-semibold -mb-px z-10'
                      : 'border-transparent text-slate-600 hover:bg-white/60 font-medium'
                  }`}
                >
                  {t.icon} <span>{t.label}</span>
                </button>
              ))}
            </div>
            {mission && inter && (
              <div className="hidden md:flex items-center gap-1.5 text-xs pb-1.5">
                <span className="px-2 py-0.5 rounded bg-white border border-slate-300/80 font-medium text-brand-navy">{mission.name}</span>
                <span className="text-slate-400">/</span>
                <span className="px-2 py-0.5 rounded bg-brand-teal/10 border border-brand-teal/30 font-semibold text-brand-tealDark">{inter.name}</span>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#F3F6FB]">
            {state.activeTab === 'manager' && (
              <div className="max-w-5xl mx-auto space-y-5">
                <div className="flex items-center justify-between">
                  <h1 className="text-lg font-bold text-brand-navy">View of Manager — Missions</h1>
                  <button onClick={() => setModal({ type: 'mission', item: null })} className="px-3.5 py-2 rounded-lg bg-brand-cobalt hover:bg-brand-cobaltHover text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                    <Plus className="w-4 h-4" /> New Mission
                  </button>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden divide-y divide-slate-100">
                  {state.missions.map((m) => (
                    <div key={m.id} className={`px-4 py-3 flex items-center justify-between gap-3 ${m.id === mission?.id ? 'bg-brand-cobalt/5 border-l-4 border-l-brand-cobalt' : ''}`}>
                      <div>
                        <div className="font-semibold text-brand-navy">{m.name}</div>
                        <div className="text-xs text-slate-500">{m.interactions.length} scenarios · {formatDateCM(m.createdAt)}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => setState((s) => ({ ...s, selectedMissionId: m.id, selectedInteractionId: m.interactions[0]?.id || '', activeTab: 'mission' }))} className="px-2.5 py-1.5 rounded bg-brand-cobalt hover:bg-brand-cobaltHover text-white text-xs font-medium">View Mission</button>
                        <button onClick={() => setModal({ type: 'mission', item: m })} className="px-2.5 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium">Edit…</button>
                        {state.missions.length > 1 && (
                          <button onClick={() => setState((s) => { const rem = s.missions.filter((x) => x.id !== m.id); return { ...s, missions: rem, selectedMissionId: rem[0].id, selectedInteractionId: rem[0].interactions[0]?.id || '' }; })} className="px-2.5 py-1.5 rounded bg-rose-50 text-rose-700 text-xs font-medium">Delete</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {state.activeTab === 'mission' && mission && (
              <div className="max-w-5xl mx-auto space-y-5">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <h1 className="text-xl font-bold text-brand-navy">{mission.name}</h1>
                    <p className="text-xs text-slate-500">{mission.description}</p>
                  </div>
                  <button onClick={() => setModal({ type: 'interaction', missionId: mission.id, item: null })} className="px-3.5 py-2 rounded-lg bg-brand-cobalt hover:bg-brand-cobaltHover text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                    <Plus className="w-4 h-4" /> New Interaction / Scenario
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {mission.interactions.map((it) => {
                    const an = analyzeInteraction(it);
                    return (
                      <div key={it.id} className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-sm space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-bold text-brand-navy">{it.name}</h3>
                            <p className="text-xs text-slate-500">{it.description || 'No description.'}</p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100/90 text-amber-900 border border-brand-gold/50">{an.totalDilemmas} Dilemmas</span>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <div className="flex gap-1.5">
                            <button onClick={() => setState((s) => ({ ...s, selectedInteractionId: it.id, activeTab: 'board' }))} className="px-3 py-1.5 rounded bg-brand-cobalt hover:bg-brand-cobaltHover text-white text-xs font-medium">Options Board</button>
                            <button onClick={() => setState((s) => ({ ...s, selectedInteractionId: it.id, activeTab: 'report' }))} className="px-2.5 py-1.5 rounded bg-brand-teal/10 hover:bg-brand-teal/20 text-brand-tealDark text-xs font-semibold">Report</button>
                          </div>
                          <div className="flex gap-1">
                            <button onClick={() => handleDuplicateInteraction(mission.id, it.id)} className="p-1.5 rounded hover:bg-brand-cobalt/10 text-slate-500" title="Duplicate"><Copy className="w-4 h-4" /></button>
                            <button onClick={() => setModal({ type: 'interaction', missionId: mission.id, item: it })} className="p-1.5 rounded hover:bg-slate-100 text-slate-500" title="Edit"><Pencil className="w-4 h-4" /></button>
                            {mission.interactions.length > 1 && (
                              <button onClick={() => setState((s) => ({ ...s, missions: s.missions.map((x) => x.id !== mission.id ? x : { ...x, interactions: x.interactions.filter((k) => k.id !== it.id) }) }))} className="p-1.5 rounded hover:bg-rose-50 text-rose-500" title="Delete"><Trash2 className="w-4 h-4" /></button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {state.activeTab === 'board' && inter && analysis && (
              <OptionsBoard
                inter={inter}
                analysis={analysis}
                zoom={state.boardZoom}
                showPresent={state.showPresentIntentions}
                onZoomChange={(z) => setState((s) => ({ ...s, boardZoom: z }))}
                onTogglePresent={(v) => setState((s) => ({ ...s, showPresentIntentions: v }))}
                onCyclePos={handleCyclePos}
                onCycleStated={handleCycleStated}
                onCyclePresent={handleCyclePresent}
                onTogglePref={handleTogglePref}
                onAddParty={() => setModal({ type: 'party', item: null })}
                onEditParty={(p) => setModal({ type: 'party', item: p })}
                onDeleteParty={(p) => updateCurrentInter((it) => ({ ...it, parties: it.parties.filter((x) => x.id !== p.id), options: it.options.filter((o) => o.partyId !== p.id) }))}
                onAddOption={(pid) => setModal({ type: 'option', presetPartyId: pid, item: null })}
                onEditOption={(oid) => setModal({ type: 'option', item: inter.options.find((o) => o.id === oid) })}
                onDeleteOption={(oid) => updateCurrentInter((it) => ({ ...it, options: it.options.filter((o) => o.id !== oid) }))}
                onDuplicate={() => handleDuplicateInteraction(mission.id, inter.id)}
                onOpenDoubts={() => setModal({ type: 'doubts' })}
                onGoDilemmas={() => setState((s) => ({ ...s, activeTab: 'dilemmas' }))}
              />
            )}

            {state.activeTab === 'dilemmas' && inter && analysis && (
              <DilemmasView
                inter={inter}
                analysis={analysis}
                onUpdateMessage={(f: keyof MessagesNote, val: string) =>
                  updateCurrentInter((it) => ({ ...it, messages: { ...it.messages, [f]: val } }))
                }
                onOpenReport={() => setState((s) => ({ ...s, activeTab: 'report' }))}
              />
            )}

            {state.activeTab === 'report' && mission && inter && analysis && (
              <ReportView mission={mission} inter={inter} analysis={analysis} />
            )}
          </div>
        </main>
      </div>

      {/* Simple React Modals */}
      {modal && (
        <ModalDialog
          modal={modal}
          inter={inter}
          onClose={() => setModal(null)}
          onSaveMission={(data: any, existing?: Mission) => {
            if (existing) {
              setState((s) => ({ ...s, missions: s.missions.map((m) => (m.id === existing.id ? { ...m, ...data } : m)) }));
            } else {
              const nm: Mission = {
                id: uid('m'), ...data, createdAt: new Date().toISOString(),
                interactions: [{
                  id: uid('i'), name: 'Interaction 1', description: '', createdAt: new Date().toISOString(),
                  parties: [], options: [], positions: {}, statedIntentions: {}, presentIntentions: {},
                  preferences: {}, positioningPrefs: {}, doubts: { threat: {}, coop: {} },
                  messages: { rationale: '', evidence: '', comprehensibility: '', emotionalAcceptability: '', coordination: '' }
                }]
              };
              setState((s) => ({ ...s, missions: [...s.missions, nm], selectedMissionId: nm.id, selectedInteractionId: nm.interactions[0].id, activeTab: 'mission' }));
            }
            setModal(null);
            notify(existing ? 'Mission updated' : 'Mission created');
          }}
          onSaveInteraction={(missionId: string, data: any, existing?: Interaction) => {
            if (existing) {
              setState((s) => ({ ...s, missions: s.missions.map((m) => m.id !== missionId ? m : { ...m, interactions: m.interactions.map((i) => i.id === existing.id ? { ...i, ...data } : i) }) }));
            } else {
              const ni: Interaction = {
                id: uid('i'), ...data, createdAt: new Date().toISOString(),
                parties: [], options: [], positions: {}, statedIntentions: {}, presentIntentions: {},
                preferences: {}, positioningPrefs: {}, doubts: { threat: {}, coop: {} },
                messages: { rationale: '', evidence: '', comprehensibility: '', emotionalAcceptability: '', coordination: '' }
              };
              setState((s) => ({ ...s, selectedMissionId: missionId, selectedInteractionId: ni.id, activeTab: 'board', missions: s.missions.map((m) => m.id !== missionId ? m : { ...m, interactions: [...m.interactions, ni] }) }));
            }
            setModal(null);
            notify(existing ? 'Interaction updated' : 'Interaction created');
          }}
          onSaveParty={(data: any, existing?: Party) => {
            if (existing) {
              updateCurrentInter((it) => ({ ...it, parties: it.parties.map((p) => (p.id === existing.id ? { ...p, ...data } : p)) }));
            } else {
              const np: Party = { id: uid('p'), ...data };
              updateCurrentInter((it) => ({ ...it, parties: [...it.parties, np], positions: { ...it.positions, [np.id]: {} } }));
            }
            setModal(null);
            notify(existing ? 'Party updated' : 'Party added');
          }}
          onSaveOption={(data: any, existing?: any) => {
            if (existing) {
              updateCurrentInter((it) => ({ ...it, options: it.options.map((o) => (o.id === existing.id ? { ...o, ...data } : o)) }));
            } else {
              const oid = uid('o');
              updateCurrentInter((it) => ({
                ...it,
                options: [...it.options, { id: oid, ...data }],
                statedIntentions: { ...it.statedIntentions, [oid]: 'any' },
                presentIntentions: { ...it.presentIntentions, [oid]: 'any' }
              }));
            }
            setModal(null);
            notify(existing ? 'Option updated' : 'Option added');
          }}
          onToggleDoubt={(kind: 'threat' | 'coop' | 'pos', key: string, checked: boolean) => {
            updateCurrentInter((it) => {
              if (kind === 'pos') return { ...it, positioningPrefs: { ...it.positioningPrefs, [key]: checked } };
              return { ...it, doubts: { ...it.doubts, [kind]: { ...it.doubts[kind], [key]: checked } } };
            });
          }}
        />
      )}

      {toast && (
        <div className={`fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-lg shadow-lg text-xs font-medium text-white border ${
          toast.type === 'err' ? 'bg-rose-600 border-rose-500' : toast.type === 'info' ? 'bg-brand-navy border-brand-border' : 'bg-brand-teal border-brand-mint/40'
        }`}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}

function ModalDialog({ modal, inter, onClose, onSaveMission, onSaveInteraction, onSaveParty, onSaveOption, onToggleDoubt }: any) {
  const [name, setName] = useState(modal.item?.name || modal.item?.text || '');
  const [desc, setDesc] = useState(modal.item?.description || '');
  const [role, setRole] = useState(modal.item?.managedBy || '');
  const [code, setCode] = useState(modal.item?.code || '');
  const [color, setColor] = useState(modal.item?.color || PARTY_PALETTE[(inter?.parties?.length || 0) % PARTY_PALETTE.length]);
  const [partyId, setPartyId] = useState(modal.item?.partyId || modal.presetPartyId || inter?.parties?.[0]?.id || '');

  return (
    <div className="fixed inset-0 bg-brand-navy/65 backdrop-blur-[1px] z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl border border-brand-border/30 w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-3.5 bg-gradient-to-r from-brand-navy to-brand-surface text-white flex items-center justify-between">
          <h3 className="font-semibold text-sm capitalize flex items-center gap-2">
            <span className="w-2 h-2 rotate-45 bg-brand-gold inline-block" />
            {modal.type === 'doubts' ? 'Doubts & Positioning' : `${modal.item ? 'Edit' : 'New'} ${modal.type}`}
          </h3>
          <button onClick={onClose} className="text-slate-300 hover:text-white"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-5 space-y-3 text-xs">
          {modal.type === 'mission' && (
            <>
              <div><label className="block font-semibold mb-1">Mission Name *</label><input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" /></div>
              <div><label className="block font-semibold mb-1">Managed by (role)</label><input value={role} onChange={(e) => setRole(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" /></div>
              <div><label className="block font-semibold mb-1">Description</label><textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" /></div>
            </>
          )}
          {modal.type === 'interaction' && (
            <>
              <div><label className="block font-semibold mb-1">Interaction Name *</label><input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" /></div>
              <div><label className="block font-semibold mb-1">Description</label><textarea rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" /></div>
            </>
          )}
          {modal.type === 'party' && (
            <>
              <div><label className="block font-semibold mb-1">Party Name *</label><input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block font-semibold mb-1">Short Code</label><input maxLength={2} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase" /></div>
                <div><label className="block font-semibold mb-1">Color</label><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full h-9 rounded-lg border border-slate-300 p-1" /></div>
              </div>
            </>
          )}
          {modal.type === 'option' && (
            <>
              <div>
                <label className="block font-semibold mb-1">Owner Party</label>
                <select value={partyId} onChange={(e) => setPartyId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white">
                  {inter?.parties?.map((p: Party) => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}
                </select>
              </div>
              <div><label className="block font-semibold mb-1">Option Description *</label><input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" /></div>
            </>
          )}
          {modal.type === 'doubts' && inter && (
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {inter.parties.flatMap((pA: Party) =>
                inter.parties.filter((pB: Party) => pB.id !== pA.id).map((pB: Party) => {
                  const k = `${pA.id}:${pB.id}`;
                  return (
                    <div key={k} className="p-2.5 space-y-1">
                      <div className="font-semibold">{pA.name} → {pB.name}</div>
                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-600">
                        <label className="inline-flex items-center gap-1"><input type="checkbox" checked={getDoubt(inter, 'threat', pA.id, pB.id)} onChange={(e) => onToggleDoubt('threat', k, e.target.checked)} /> Doubts {pB.code}'s threat</label>
                        <label className="inline-flex items-center gap-1"><input type="checkbox" checked={getDoubt(inter, 'coop', pA.id, pB.id)} onChange={(e) => onToggleDoubt('coop', k, e.target.checked)} /> Doubts {pB.code}'s promise</label>
                        <label className="inline-flex items-center gap-1"><input type="checkbox" checked={getPositioningPref(inter, pA.id, pB.id)} onChange={(e) => onToggleDoubt('pos', k, e.target.checked)} /> Prefers {pB.code} over own</label>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button onClick={onClose} className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">Close</button>
          {modal.type !== 'doubts' && (
            <button
              onClick={() => {
                if (!name.trim()) return;
                if (modal.type === 'mission') onSaveMission({ name: name.trim(), managedBy: role, telephone: '', email: '', description: desc }, modal.item);
                if (modal.type === 'interaction') onSaveInteraction(modal.missionId, { name: name.trim(), description: desc }, modal.item);
                if (modal.type === 'party') onSaveParty({ name: name.trim(), code: (code || name.slice(0, 1)).toUpperCase(), color }, modal.item);
                if (modal.type === 'option') onSaveOption({ partyId, text: name.trim() }, modal.item);
              }}
              className="px-3.5 py-1.5 rounded-lg bg-brand-cobalt hover:bg-brand-cobaltHover text-white text-xs font-semibold shadow-sm"
            >
              Save
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
