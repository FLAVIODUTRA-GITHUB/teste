import React, { useMemo } from "react";
import { ImpProcess, CctCeMercanteDetail, InvoiceAgDetail, SeguroDetail, DocumentoProcesso } from "../types";
import { isWithin10DaysOfETA, isValidCeMercante } from "../utils";
import { 
  Plus, 
  Search, 
  Filter, 
  Check, 
  AlertTriangle, 
  Clock, 
  ExternalLink, 
  TrendingUp, 
  Plane, 
  Ship, 
  Lock, 
  FileText, 
  ShieldAlert, 
  DollarSign, 
  UserCheck 
} from "lucide-react";

interface DashboardProps {
  processes: ImpProcess[];
  cctDetails: Record<string, CctCeMercanteDetail>;
  invoiceDetails: Record<string, InvoiceAgDetail>;
  seguroDetails: Record<string, SeguroDetail>;
  documents: DocumentoProcesso[];
  onNavigateTab: (tab: any) => void;
  onSelectProcessId: (id: string) => void;
}

export default function Dashboard({
  processes,
  cctDetails,
  invoiceDetails,
  seguroDetails,
  documents,
  onNavigateTab,
  onSelectProcessId
}: DashboardProps) {

  // Dynamic calculations based on user prompt criteria
  const metrics = useMemo(() => {
    const total = processes.length;
    
    const air = processes.filter(p => p.modal === "AIR").length;
    const sea = processes.filter(p => p.modal === "SEA").length;

    // Processos Finalizados: Status is FINALIZADO or CARGA NO DESTINO or CANCELADO
    const finalizados = processes.filter(p => 
      p.statusOperacional === "FINALIZADO" || 
      p.statusOperacional === "CARGA NO DESTINO" || 
      p.statusOperacional === "CANCELADO PELO CLIENTE" ||
      p.statusOperacional === "CANCELADO"
    ).length;

    // Processos Ativos: anything not final or cancelled
    const ativos = total - finalizados;

    // ETA nos próximos 10 dias
    const eta10Dias = processes.filter(p => {
      // exclude finalized
      if (p.statusOperacional === "FINALIZADO" || p.statusOperacional === "CANCELADO") return false;
      return isWithin10DaysOfETA(p.eta);
    }).length;

    // CCT/CE pendente: Sea processes with cctCeMercante: false
    const cctPendente = processes.filter(p => p.modal === "SEA" && !p.cctCeMercante).length;

    // Processos com DTA
    const comDta = processes.filter(p => p.possuiDta).length;

    // Processos com entrega rodoviária
    const comRodo = processes.filter(p => p.possuiEntregaRodo).length;

    // Processos com seguro
    const comSeguro = processes.filter(p => p.possuiSeguro).length;

    // Invoices pendentes: Invoices without vencimento or marked as value 0 or missing in system
    const invoicesPendentes = processes.filter(p => {
      const inv = invoiceDetails[p.id];
      return !inv || !inv.invoiceNumero || inv.valor === 0;
    }).length;

    // Documentos pendentes: Process without uploaded documents or with draftStatus "Não Enviado"
    const documentosPendentes = processes.filter(p => {
      const docs = documents.filter(d => d.processId === p.id);
      return docs.length === 0 || p.draftStatus === "Não Enviado";
    }).length;

    return {
      total,
      air,
      sea,
      ativos,
      finalizados,
      eta10Dias,
      cctPendente,
      comDta,
      comRodo,
      comSeguro,
      invoicesPendentes,
      documentosPendentes
    };
  }, [processes, invoiceDetails, documents]);

  // Find sea processes with ETA within 10 days and empty CE number
  const cctAlerts = useMemo(() => {
    return processes.filter(p => {
      if (p.modal !== "SEA") return false;
      const cct = cctDetails[p.id];
      const hasCe = cct && isValidCeMercante(cct.ceMercanteNumero);
      return isWithin10DaysOfETA(p.eta) && !hasCe;
    });
  }, [processes, cctDetails]);

  // Status distributions for chart rendering
  const statusDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    processes.forEach(p => {
      const status = p.statusOperacional || "NOVO";
      counts[status] = (counts[status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [processes]);

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Top Welcome Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
            📊 Cockpit Operacional
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            Sincronização em tempo real dos modais Aéreo (AIR) e Marítimo (SEA).
          </p>
        </div>
        <div className="text-xs font-mono text-slate-400 bg-white/5 border border-white/10 rounded-xl px-4 py-2 flex items-center gap-2 backdrop-blur-sm self-start">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Servidor de Nuvem Ativo</span>
        </div>
      </div>

      {/* Grid of 12 required metrics cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        
        {/* Total Processos */}
        <div onClick={() => onNavigateTab("IMP_AIR_SEA")} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition duration-200 cursor-pointer group">
          <span className="text-xs text-slate-400 font-semibold block">Total de Processos</span>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-3xl font-black text-white">{metrics.total}</span>
            <span className="text-xxs px-2 py-0.5 bg-blue-500/10 text-blue-400 font-bold rounded-full group-hover:scale-105 transition border border-blue-500/20">Ver Lista</span>
          </div>
        </div>

        {/* Ativos */}
        <div onClick={() => onNavigateTab("IMP_AIR_SEA")} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition duration-200 cursor-pointer group">
          <span className="text-xs text-slate-400 font-semibold block text-blue-400">Processos Ativos</span>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-3xl font-black text-blue-300">{metrics.ativos}</span>
            <span className="h-2 w-2 rounded-full bg-blue-400" />
          </div>
        </div>

        {/* Finalizados */}
        <div onClick={() => onNavigateTab("PROCESSOS_FINALIZADOS")} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition duration-200 cursor-pointer group">
          <span className="text-xs text-slate-400 font-semibold block text-emerald-400">Processos Finalizados</span>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-3xl font-black text-emerald-300">{metrics.finalizados}</span>
            <span className="text-xxs px-2 py-0.5 bg-emerald-500/10 text-emerald-400 font-bold rounded-full group-hover:scale-105 transition border border-emerald-500/20">Ver Finalizados</span>
          </div>
        </div>

        {/* Processos AIR */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition duration-200">
          <span className="text-xs text-slate-400 font-semibold block flex items-center gap-1.5">
            <Plane className="h-3.5 w-3.5 text-sky-450 shrink-0" /> Processos AIR (Aéreo)
          </span>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-3xl font-black text-sky-300">{metrics.air}</span>
            <span className="text-[10px] text-sky-400 uppercase font-mono">Aeroportos</span>
          </div>
        </div>

        {/* Processos SEA */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition duration-200">
          <span className="text-xs text-slate-400 font-semibold block flex items-center gap-1.5">
            <Ship className="h-3.5 w-3.5 text-indigo-400 shrink-0" /> Processos SEA (Marítimo)
          </span>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-3xl font-black text-indigo-300">{metrics.sea}</span>
            <span className="text-[10px] text-indigo-400 uppercase font-mono">Portos</span>
          </div>
        </div>

        {/* ETA próximo 10 dias */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition duration-200">
          <span className="text-xs text-slate-400 font-semibold block text-amber-400 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0" /> ETA nos próximos 10 dias
          </span>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-3xl font-black text-amber-300">{metrics.eta10Dias}</span>
            <span className="text-[10px] bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded border border-amber-500/25">Cronograma</span>
          </div>
        </div>

        {/* CCT CE Pendente */}
        <div onClick={() => onNavigateTab("CCT_CE_MERCANTE")} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition duration-200 cursor-pointer group">
          <span className="text-xs text-slate-400 font-semibold block text-red-400 flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 animate-pulse text-red-500" /> CCT/CE Pendente
          </span>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-3xl font-black text-red-400">{metrics.cctPendente}</span>
            <span className="text-[10px] bg-red-500/15 text-red-400 px-1.5 py-0.5 rounded border border-red-500/25 group-hover:scale-105 transition">Completar</span>
          </div>
        </div>

        {/* DTA */}
        <div onClick={() => onNavigateTab("DTA_RODO")} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition duration-200 cursor-pointer group">
          <span className="text-xs text-slate-400 font-semibold block text-teal-400 block">Processos com DTA</span>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-3xl font-black text-teal-300">{metrics.comDta}</span>
            <span className="text-xxs px-2 py-0.5 bg-teal-500/10 text-teal-400 font-bold rounded-full group-hover:scale-105 border border-teal-500/20 transition">DTA</span>
          </div>
        </div>

        {/* Entrega Rodoviaria */}
        <div onClick={() => onNavigateTab("DTA_RODO")} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition duration-200 cursor-pointer group">
          <span className="text-xs text-slate-400 font-semibold block text-orange-400 block">Entrega Rodoviária</span>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-3xl font-black text-orange-300">{metrics.comRodo}</span>
            <span className="text-xxs px-2 py-0.5 bg-orange-500/10 text-orange-400 font-bold rounded-full border border-orange-500/20">Frete Rodo</span>
          </div>
        </div>

        {/* Seguro */}
        <div onClick={() => onNavigateTab("SEGURO")} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition duration-200 cursor-pointer group">
          <span className="text-xs text-slate-400 font-semibold block text-purple-400 flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-purple-400" /> Seguro de Carga
          </span>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-3xl font-black text-purple-300">{metrics.comSeguro}</span>
            <span className="text-xxs px-2 py-0.5 bg-purple-500/10 text-purple-400 font-bold rounded-full border border-purple-500/25">Averbado</span>
          </div>
        </div>

        {/* Invoices Pendentes */}
        <div onClick={() => onNavigateTab("INVOICE_AG")} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition duration-200 cursor-pointer group">
          <span className="text-xs text-slate-400 font-semibold block text-indigo-400 block">Invoices Pendentes</span>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-3xl font-black text-indigo-300">{metrics.invoicesPendentes}</span>
            <span className="text-xxs px-2 py-0.5 bg-indigo-500/10 text-indigo-400 font-bold rounded-full border border-indigo-500/25">AG Billing</span>
          </div>
        </div>

        {/* Documentos Pendentes */}
        <div onClick={() => onNavigateTab("DOCUMENTOS")} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col justify-between backdrop-blur-md shadow-lg hover:bg-white/10 transition duration-200 cursor-pointer group font-sans">
          <span className="text-xs text-slate-400 font-semibold block text-slate-300 flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-slate-400" /> Documentos Pendentes
          </span>
          <div className="flex items-baseline justify-between mt-3">
            <span className="text-3xl font-black text-slate-300">{metrics.documentosPendentes}</span>
            <span className="text-xxs px-2 py-0.5 bg-white/5 text-slate-300 font-extrabold rounded-full border border-white/10">Anexar</span>
          </div>
        </div>

      </div>

      {/* Critical Alarm & Visual status ratios layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-sans">
        
        {/* Left Side: Alarm Center (CCT alert for nearest ETA) */}
        <div className="lg:col-span-7 bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
            <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle className="h-4.5 w-4.5 text-red-500 animate-pulse" />
              Central de Alertas Críticos (CCT/CE)
            </h3>
            <span className="text-[10px] bg-red-500/15 text-red-500 border border-red-500/20 px-2 py-0.5 rounded-full font-bold">
              Correção de Erros
            </span>
          </div>

          {cctAlerts.length > 0 ? (
            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {cctAlerts.map(p => (
                <div key={p.id} className="p-4 bg-red-950/20 border border-red-500/20 rounded-2xl flex items-center justify-between gap-4 transition hover:bg-red-950/30">
                  <div className="space-y-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs font-bold text-white bg-red-500/20 border border-red-505/30 px-2 py-0.5 rounded-md">{p.id}</span>
                      <span className="text-xs font-semibold text-slate-300 max-w-[150px] truncate">{p.client}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      ETA em <span className="text-red-400 font-bold font-mono">{p.eta}</span> desde porto <span className="font-extrabold text-slate-300">{p.originIata}</span> sem número de CE Mercante registrado.
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onSelectProcessId(p.id);
                      onNavigateTab("CCT_CE_MERCANTE");
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 bg-red-650 hover:bg-red-550 border border-red-500/25 text-[10px] text-white font-extrabold rounded-xl transition cursor-pointer shrink-0"
                  >
                    Resolver <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 flex flex-col items-center justify-center text-slate-500 font-mono text-center space-y-2">
              <Check className="h-10 w-10 text-emerald-500 bg-emerald-500/10 p-2 rounded-2xl" />
              <span className="text-xs">Ufa! Nenhum processo marítimo crítico com ETA próxima sem CE Mercante.</span>
            </div>
          )}
        </div>

        {/* Right Side: Ratios Visual chart & logs progress */}
        <div className="lg:col-span-5 bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md shadow-xl flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2 border-b border-white/10 pb-4">
              <TrendingUp className="h-4.5 w-4.5 text-blue-400" />
              Relação de Processos por Modal
            </h3>

            {/* Micro HTML bar chart block representation */}
            <div className="space-y-4 pt-2">
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1 font-semibold">
                  <span>⚓ Marítimo (SEA)</span>
                  <span>{metrics.sea} processos ({metrics.total > 0 ? Math.round((metrics.sea / metrics.total) * 100) : 0}%)</span>
                </div>
                <div className="w-full bg-slate-950/40 rounded-full h-2.5 overflow-hidden border border-white/5">
                  <div 
                    className="bg-indigo-500 h-full rounded-full transition-all duration-500" 
                    style={{ width: `${metrics.total > 0 ? (metrics.sea / metrics.total) * 100 : 0}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-sky-400 mb-1 font-semibold">
                  <span>✈️ Aéreo (AIR)</span>
                  <span>{metrics.air} processos ({metrics.total > 0 ? Math.round((metrics.air / metrics.total) * 100) : 0}%)</span>
                </div>
                <div className="w-full bg-slate-950/40 rounded-full h-2.5 overflow-hidden border border-white/5">
                  <div 
                    className="bg-sky-405 h-full rounded-full transition-all duration-500" 
                    style={{ width: `${metrics.total > 0 ? (metrics.air / metrics.total) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 mt-6 md:mt-2">
            <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest block mb-2 font-mono">Consórcio de Operadores</h4>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-blue-700 to-indigo-500 flex items-center justify-center font-bold text-xs text-white shadow-md border border-white/10">F</div>
              <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center font-bold text-xs text-white shadow-md border border-white/10 ml-[-10px]">J</div>
              <div className="text-[11px] text-slate-300 font-medium ml-2">
                <strong>{processes.map(p => p.responsible).filter((v, i, a) => x => v && a.indexOf(v) === i).length} operadores conectados</strong> sincronizando tarefas de despachos.
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
