import React, { useState, useEffect } from "react";
import { 
  ActiveTab, 
  SpreadsheetState, 
  ImpProcess, 
  CctCeMercanteDetail, 
  DtaRodoDetail, 
  InvoiceAgDetail, 
  SeguroDetail, 
  User 
} from "./types";
import { INITIAL_STATE } from "./sampleData";

// Components Imports
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import Spreadsheet from "./components/Spreadsheet";
import EmailGenerator from "./components/EmailGenerator";
import ExportImport from "./components/ExportImport";
import DocumentManager from "./components/DocumentManager";
import HistoryLogTable from "./components/HistoryLogTable";
import FinishedProcesses from "./components/FinishedProcesses";
import UserAccountsConfig from "./components/UserAccountsConfig";
import StatusTracker from "./components/StatusTracker";

// Icons 
import {
  Briefcase,
  Layers,
  Sparkles,
  RefreshCw,
  Mail,
  HelpCircle,
  FileSpreadsheet,
  Globe,
  BellRing,
  LogOut,
  LayoutDashboard,
  Shield,
  FileText,
  History,
  Archive,
  Settings,
  UserCheck,
  Compass
} from "lucide-react";

export default function App() {
  // Session handling state
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("CSK_USER");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  // State initialized with fallback preloads, then updated dynamically via cloud
  const [state, setState] = useState<SpreadsheetState>(INITIAL_STATE);
  const [activeTab, setActiveTab] = useState<ActiveTab>("DASHBOARD");
  const [selectedProcessId, setSelectedProcessId] = useState<string>("");
  const [syncing, setSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  // Sync state with cloud database server
  const fetchState = async (showSpinner = false) => {
    if (showSpinner) setSyncing(true);
    try {
      const res = await fetch("/api/state");
      if (res.ok) {
        const data = await res.json();
        setState(data);
        setLastSyncTime(new Date().toLocaleTimeString("pt-BR"));
      }
    } catch (err) {
      console.error("Cloud syncing failed:", err);
    } finally {
      if (showSpinner) setSyncing(false);
    }
  };

  // On Login success, set session and retrieve state
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem("CSK_USER", JSON.stringify(user));
    setActiveTab("DASHBOARD");
  };

  // Handle Log out clean wipe
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("CSK_USER");
    setActiveTab("DASHBOARD");
  };

  // Fetch state on mount if user is logged in
  useEffect(() => {
    if (currentUser) {
      fetchState(true);

      // Sincronização automática em tempo real: poll server every 8 seconds
      const timer = setInterval(() => {
        fetchState(false);
      }, 8000);

      return () => clearInterval(timer);
    }
  }, [currentUser]);

  // Update State on Server to trigger validations and auto log histories
  const handleUpdateState = async (
    processes: ImpProcess[],
    cctDetails: Record<string, CctCeMercanteDetail>,
    dtaDetails: Record<string, DtaRodoDetail>,
    invoiceDetails: Record<string, InvoiceAgDetail>,
    seguroDetails: Record<string, SeguroDetail>
  ) => {
    setSyncing(true);
    try {
      // Automatically detect any Process ID renames to keep documents and history in sync
      let updatedDocuments = [...state.documents];
      let updatedHistory = [...state.history];

      processes.forEach((proc) => {
        const oldProc = state.processes.find(p => p.proposalId === proc.proposalId);
        if (oldProc && oldProc.id !== proc.id) {
          const oldId = oldProc.id;
          const newId = proc.id;
          console.log(`Client detected process ID rename from ${oldId} to ${newId}`);
          
          updatedDocuments = updatedDocuments.map(doc => 
            doc.processId === oldId ? { ...doc, processId: newId } : doc
          );
          
          updatedHistory = updatedHistory.map(h => 
            h.processId === oldId ? { ...h, processId: newId } : h
          );

          if (selectedProcessId === oldId) {
            setSelectedProcessId(newId);
          }
        }
      });

      const payload: SpreadsheetState = {
        processes,
        cctDetails,
        dtaDetails,
        invoiceDetails,
        seguroDetails,
        documents: updatedDocuments,
        history: updatedHistory
      };

      const res = await fetch("/api/state", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": currentUser?.email || "anonimo@csklogistica.com",
          "x-user-name": currentUser?.name || "Anonimo"
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        setState(data);
        setLastSyncTime(new Date().toLocaleTimeString("pt-BR"));
      } else {
        const errData = await res.json();
        alert("Erro ao salvar dados no servidor: " + (errData.error || "Desconhecido"));
      }
    } catch (err) {
      console.error("Failed to Post state:", err);
      // fallback local updates in case of connection drop
      // We will derive updated lists again to be safe
      let updatedDocuments = [...state.documents];
      let updatedHistory = [...state.history];
      processes.forEach((proc) => {
        const oldProc = state.processes.find(p => p.proposalId === proc.proposalId);
        if (oldProc && oldProc.id !== proc.id) {
          const oldId = oldProc.id;
          const newId = proc.id;
          updatedDocuments = updatedDocuments.map(doc => 
            doc.processId === oldId ? { ...doc, processId: newId } : doc
          );
          updatedHistory = updatedHistory.map(h => 
            h.processId === oldId ? { ...h, processId: newId } : h
          );
        }
      });

      setState({
        processes,
        cctDetails,
        dtaDetails,
        invoiceDetails,
        seguroDetails,
        documents: updatedDocuments,
        history: updatedHistory
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleRestoreState = async (newState: SpreadsheetState) => {
    setState(newState);
    // synchronize restored database as well
    await handleUpdateState(
      newState.processes,
      newState.cctDetails,
      newState.dtaDetails,
      newState.invoiceDetails,
      newState.seguroDetails
    );
  };

  // Recover / Re-open a finished process
  const handleRecoverProcess = (id: string) => {
    const next = state.processes.map(p => {
      if (p.id === id) {
        return { ...p, statusOperacional: "EMBARCADO" };
      }
      return p;
    });
    handleUpdateState(next, state.cctDetails, state.dtaDetails, state.invoiceDetails, state.seguroDetails);
    setActiveTab("IMP_AIR_SEA");
  };

  // Reset standard mock database elements
  const handleResetToPreloads = async () => {
    if (window.confirm("Deseja redefinir a planilha de processos aos dados de propostas originais? Suas alterações salvas em nuvem serão substituídas.")) {
      await handleRestoreState(INITIAL_STATE);
      setActiveTab("DASHBOARD");
    }
  };

  // Show login screen if session is not active
  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const isClientView = currentUser.role === "CLIENTE";

  return (
    <div className="min-h-screen bg-[#070b19] text-slate-200 flex flex-col font-sans selection:bg-blue-600 selection:text-white relative overflow-x-hidden">
      
      {/* Background radial overlays */}
      <div className="absolute top-[-100px] right-[-100px] w-96 h-96 bg-blue-500/5 blur-[120px] pointer-events-none z-0"></div>
      <div className="absolute bottom-[20%] left-[-150px] w-[500px] h-[500px] bg-indigo-500/5 blur-[150px] pointer-events-none z-0"></div>

      {/* Corporate Platform Header */}
      <header className="bg-slate-900/40 border-b border-white/10 backdrop-blur-xl sticky top-0 z-40 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-blue-600 to-blue-500 p-2.5 rounded-xl shadow-[0_0_15px_rgba(59,130,246,0.3)] shrink-0">
              <Briefcase className="h-5.5 w-5.5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black tracking-tight text-white">
                  CSK Logística Follow Up
                </h1>
                <span className="text-[10px] bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider font-mono">
                  SaaS Portal
                </span>
                {syncing && (
                  <RefreshCw className="h-3 w-3 text-blue-400 animate-spin shrink-0" />
                )}
              </div>
              <p className="text-xs text-slate-400 font-medium">
                Gerenciador e Follow Up de Processos de Importação AIR & SEA
              </p>
            </div>
          </div>

          {/* Quick Toolbar and active session operators profile */}
          <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap justify-between sm:justify-start">
            
            <div className="text-right text-xs">
              <div className="font-semibold text-slate-200 flex items-center gap-1.5 justify-end">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-white font-bold">{currentUser.name}</span>
                <span className="text-[9.5px] uppercase bg-white/5 border border-white/10 px-1.5 py-0.5 rounded text-slate-400 font-mono">
                  {currentUser.role}
                </span>
              </div>
              <div className="text-[10px] text-slate-450 mt-0.5 font-mono">
                {lastSyncTime ? `Sincronizado: ${lastSyncTime}` : "Sincronizando..."}
              </div>
            </div>

            <div className="h-7 w-px bg-white/10 hidden sm:block" />

            {currentUser.role === "ADMIN" && (
              <button
                onClick={handleResetToPreloads}
                title="Wipe database and return preloads"
                className="p-2 bg-white/5 hover:bg-white/10 text-slate-350 hover:text-white rounded-xl transition cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            )}

            <button
              onClick={handleLogout}
              title="Sair do Sistema"
              className="p-2.5 bg-red-650/20 hover:bg-red-650/40 text-red-400 hover:text-red-300 rounded-xl transition cursor-pointer border border-red-500/10 hover:border-red-500/25 flex items-center gap-1.5 font-bold text-xs"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>

          </div>

        </div>
      </header>

      {/* Global Navigation Tabs Bar */}
      <div className="bg-slate-950/40 border-b border-white/5 p-2 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex gap-1 overflow-x-auto select-none no-scrollbar scrolling-touch">
          
          <button
            onClick={() => setActiveTab("DASHBOARD")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === "DASHBOARD" ? "bg-blue-600 text-white font-black" : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <LayoutDashboard className="h-4.5 w-4.5" />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab("IMP_AIR_SEA")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
              ["IMP_AIR_SEA", "CCT_CE_MERCANTE", "DTA_RODO", "INVOICE_AG", "SEGURO"].includes(activeTab) 
                ? "bg-blue-600 text-white font-black" 
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <FileSpreadsheet className="h-4.5 w-4.5" />
            <span>Planilha MultiAbas</span>
          </button>

          <button
            onClick={() => setActiveTab("STATUS")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === "STATUS" ? "bg-blue-600 text-white font-black" : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Compass className="h-4.5 w-4.5 text-blue-400" />
            <span>Rastreamento Visual 🗺️</span>
          </button>

          <button
            onClick={() => setActiveTab("DOCUMENTOS")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === "DOCUMENTOS" ? "bg-blue-600 text-white font-black" : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <FileText className="h-4.5 w-4.5" />
            <span>Anexos ({state.documents.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("HISTORICO")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === "HISTORICO" ? "bg-blue-600 text-white font-black" : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <History className="h-4.5 w-4.5" />
            <span>Histórico ({state.history.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("PROCESSOS_FINALIZADOS")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === "PROCESSOS_FINALIZADOS" ? "bg-blue-600 text-white font-black" : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Archive className="h-4.5 w-4.5" />
            <span>Outbox Finalizados</span>
          </button>

          <button
            onClick={() => setActiveTab("NOTIFICACOES")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === "NOTIFICACOES" ? "bg-blue-600 text-white font-black" : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Mail className="h-4.5 w-4.5" />
            <span>Gerador E-mails</span>
          </button>

          <button
            onClick={() => setActiveTab("CONFIGURACOES")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === "CONFIGURACOES" ? "bg-blue-600 text-white font-black" : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Settings className="h-4.5 w-4.5" />
            <span>Despachantes</span>
          </button>

        </div>
      </div>

      {/* Main Active Page Display Screen container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6 relative z-10">

        {activeTab === "DASHBOARD" && (
          <Dashboard
            processes={state.processes}
            cctDetails={state.cctDetails}
            invoiceDetails={state.invoiceDetails}
            seguroDetails={state.seguroDetails}
            documents={state.documents}
            onNavigateTab={setActiveTab}
            onSelectProcessId={setSelectedProcessId}
          />
        )}

        {["IMP_AIR_SEA", "CCT_CE_MERCANTE", "DTA_RODO", "INVOICE_AG", "SEGURO"].includes(activeTab) && (
          <Spreadsheet
            processes={state.processes}
            cctDetails={state.cctDetails}
            dtaDetails={state.dtaDetails}
            invoiceDetails={state.invoiceDetails}
            seguroDetails={state.seguroDetails}
            history={state.history}
            onUpdateState={handleUpdateState}
            activeTab={activeTab === "DASHBOARD" ? "IMP_AIR_SEA" : activeTab}
            onChangeTab={setActiveTab}
            onSelectProcessForEmail={setSelectedProcessId}
          />
        )}

        {activeTab === "STATUS" && (
          <StatusTracker
            processes={state.processes}
            cctDetails={state.cctDetails}
            dtaDetails={state.dtaDetails}
          />
        )}

        {activeTab === "DOCUMENTOS" && (
          <DocumentManager
            documents={state.documents}
            processes={state.processes}
            currentUser={currentUser}
            onUploadSuccess={(synchronizedState) => setState(synchronizedState)}
            onDeleteSuccess={(synchronizedState) => setState(synchronizedState)}
          />
        )}

        {activeTab === "HISTORICO" && (
          <HistoryLogTable history={state.history} />
        )}

        {activeTab === "PROCESSOS_FINALIZADOS" && (
          <FinishedProcesses 
            processes={state.processes} 
            onRecoverProcess={handleRecoverProcess} 
          />
        )}

        {activeTab === "NOTIFICACOES" && (
          <EmailGenerator
            processes={state.processes}
            selectedProcessId={selectedProcessId}
            onSelectProcessId={setSelectedProcessId}
          />
        )}

        {activeTab === "CONFIGURACOES" && (
          <UserAccountsConfig 
            currentUser={currentUser} 
            onUpdateCurrentUser={setCurrentUser} 
          />
        )}

        {/* Global interactive import/export and backup panel at the footer of main lists */}
        {["IMP_AIR_SEA", "CCT_CE_MERCANTE", "DTA_RODO", "INVOICE_AG", "SEGURO"].includes(activeTab) && (
          <ExportImport
            state={state}
            onRestoreState={handleRestoreState}
          />
        )}

      </main>

      {/* Global corporate status layout */}
      <footer className="mt-auto py-6 border-t border-white/10 bg-slate-950/40 backdrop-blur-md text-slate-500 text-center select-none text-[11px] font-mono relative z-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-2">
          <span>© 2026 CSK Logística. Servidor de Transmissão Corporativo.</span>
          <div className="flex gap-4">
            <span className="hover:text-slate-300 font-bold flex items-center gap-1">
              <Globe className="h-3.5 w-3.5 text-blue-400" /> Sincronização Ativa em Nuvem
            </span>
            <span>Estação: BR-CE-CCT-SaaS</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
