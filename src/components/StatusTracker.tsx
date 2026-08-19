import React, { useState, useMemo, useEffect } from "react";
import { 
  ImpProcess, 
  ModalType, 
  CctCeMercanteDetail, 
  DtaRodoDetail 
} from "../types";
import { 
  Search, 
  Filter, 
  Truck, 
  Plane, 
  Ship, 
  MapPin, 
  RefreshCw, 
  CheckCircle2, 
  ArrowRight, 
  Calendar, 
  Lock, 
  User, 
  FileText, 
  Compass, 
  Clock, 
  Check, 
  Map, 
  Award,
  AlertCircle,
  ChevronDown
} from "lucide-react";
import { getIataDetails } from "../iataCodes";

interface StatusTrackerProps {
  processes: ImpProcess[];
  cctDetails: Record<string, CctCeMercanteDetail>;
  dtaDetails: Record<string, DtaRodoDetail>;
}

export default function StatusTracker({
  processes,
  cctDetails,
  dtaDetails
}: StatusTrackerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [modalFilter, setModalFilter] = useState<"ALL" | ModalType>("ALL");
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [isOpenStatusDropdown, setIsOpenStatusDropdown] = useState(false);
  const [selectedProcessId, setSelectedProcessId] = useState<string | null>(
    processes.length > 0 ? processes[0].id : null
  );

  const [trackNumber, setTrackNumber] = useState("");

  // Helper search list matching MAWB, MBL, HAWB, HBL, Booking, or Container
  const foundProcess = useMemo(() => {
    const rawVal = trackNumber.trim().toLowerCase();
    if (rawVal.length < 3) return null;
    return processes.find((p) => {
      return (
        p.id.toLowerCase().includes(rawVal) ||
        (p.mawbMbl || "").toLowerCase().includes(rawVal) ||
        (p.hawbHbl || "").toLowerCase().includes(rawVal) ||
        (p.containerNumber || "").toLowerCase().includes(rawVal) ||
        (p.bookingReference || "").toLowerCase().includes(rawVal)
      );
    }) || null;
  }, [processes, trackNumber]);

  // Dynamic set of operational statuses
  const allOperationalStatuses = useMemo(() => {
    const statusesSet = new Set<string>();
    processes.forEach((p) => {
      if (p.statusOperacional) {
        statusesSet.add(p.statusOperacional);
      }
    });
    return Array.from(statusesSet).filter(Boolean).sort();
  }, [processes]);

  // Filter processes
  const filteredProcesses = useMemo(() => {
    return processes.filter((p) => {
      // Exclude finalized or canceled optionally? No, let's show all active so they can track completed ones too!
      const matchSearch = 
        p.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.shipper.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.bookingReference.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.mawbMbl || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.hawbHbl || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.containerNumber || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.statusOperacional || "").toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchModal = modalFilter === "ALL" || p.modal === modalFilter;
      const matchStatus = statusFilter.length === 0 || statusFilter.includes(p.statusOperacional || "BOOKING");
      
      return matchSearch && matchModal && matchStatus;
    });
  }, [processes, searchTerm, modalFilter, statusFilter]);

  // Selected process details
  const selectedProcess = useMemo(() => {
    if (!selectedProcessId) return null;
    return processes.find((p) => p.id === selectedProcessId) || null;
  }, [processes, selectedProcessId]);

  // Adjust selection when filtered list changes
  useEffect(() => {
    if (filteredProcesses.length > 0) {
      const isStillInList = filteredProcesses.some((p) => p.id === selectedProcessId);
      if (!isStillInList) {
        setSelectedProcessId(filteredProcesses[0].id);
      }
    } else {
      setSelectedProcessId(null);
    }
  }, [filteredProcesses, selectedProcessId]);

  // Multi-step math status resolver
  const getStepStatus = (
    process: ImpProcess, 
    stepIndex: number
  ): { status: "completed" | "active" | "pending"; title: string; desc: string; date?: string } => {
    const isAir = process.modal === ModalType.AIR;
    const hasDtaOrRodo = process.possuiDta || process.possuiEntregaRodo;
    const opStatus = (process.statusOperacional || "BOOKING").toUpperCase();

    // Step definitions list
    // 0: Coleta na Origem
    // 1: Saída (Porto ou Aeroporto)
    // 2: Transbordo (Conexão)
    // 3: Chegada no Destino
    // 4: Remoção DTA / Rodoviária (Only if hasDtaOrRodo)

    switch (stepIndex) {
      case 0: { // Coleta na Origem
        const isCompleted = process.coletaCarga || !["BOOKING", "AGUARDANDO SI"].includes(opStatus);
        return {
          status: isCompleted ? "completed" : "active",
          title: "Coleta na Origem",
          desc: isCompleted 
            ? "Carga devidamente coletada no Shipper e enviada ao terminal de origem." 
            : "Aguardando agendamento de coleta junto ao exportador no país de origem.",
          date: process.shippingInstructionsDate ? `Instruções: ${process.shippingInstructionsDate}` : undefined
        };
      }
      case 1: { // Saída da Origem
        const isDone = !["BOOKING", "AGUARDANDO SI"].includes(opStatus);
        const isActive = process.coletaCarga && ["BOOKING", "AGUARDANDO SI"].includes(opStatus);
        
        let label = "Saída do Porto (Origem)";
        let textPlaceholder = `Aguardando embarque marítimo programado para ETD: ${process.etd}.`;
        if (isAir) {
          label = "Saída do Aeroporto (Origem)";
          textPlaceholder = `Aguardando partida do voo programado para ETD: ${process.etd}.`;
        }

        if (isDone) {
          textPlaceholder = isAir 
            ? `Voo decolou confirmado de ${process.originIata} em ${process.etd}.` 
            : `Navio desatracou confirmado de ${process.originIata} em ${process.etd}.`;
        }

        return {
          status: isDone ? "completed" : isActive ? "active" : "pending",
          title: label,
          desc: textPlaceholder,
          date: `ETD: ${process.etd}`
        };
      }
      case 2: { // Transbordo
        const isDone = ["TRANSITO ADUANEIRO", "DESTINO", "CARGA NO DESTINO", "FINALIZADO"].includes(opStatus);
        const isActive = opStatus === "EMBARCADO";

        let textPlaceholder = "Aguardando transbordo intermediário e conexões pendentes.";
        if (isActive) {
          textPlaceholder = "Transbordo em andamento ou conexões do voo/navio em andamento.";
        } else if (isDone) {
          textPlaceholder = "Carga transbordada e conexões concluídas com sucesso.";
        }

        return {
          status: isDone ? "completed" : isActive ? "active" : "pending",
          title: isAir ? "Conexão de Voo" : "Transbordo / Porto de Conexão",
          desc: textPlaceholder,
          date: "Trânsito"
        };
      }
      case 3: { // Chegada no Destino
        const isDone = ["DESTINO", "CARGA NO DESTINO", "FINALIZADO"].includes(opStatus);
        const isActive = opStatus === "TRANSITO ADUANEIRO";

        let textPlaceholder = `Previsão de descargas no terminal alfandegado para ETA: ${process.eta}.`;
        if (isActive) {
          textPlaceholder = `Equipes prontas! Carga em trânsito com atracação/pouso próximo para ETA: ${process.eta}.`;
        } else if (isDone) {
          textPlaceholder = `Desembarque concluído na alfândega em ${process.destIata}. Presenças de carga registrada.`;
        }

        return {
          status: isDone ? "completed" : isActive ? "active" : "pending",
          title: `Chegada no Destino (${process.destIata})`,
          desc: textPlaceholder,
          date: `ETA: ${process.eta}`
        };
      }
      case 4: { // Remoção DTA / Rodoviário (Se possuir)
        if (!hasDtaOrRodo) {
          return {
            status: "pending",
            title: "Remoção DTA ou Entrega Rodo",
            desc: "Etapa não aplicável para este processo."
          };
        }

        const dtaDetail = dtaDetails[process.id];
        const hasConclusao = dtaDetail && dtaDetail.conclusaoTransito;
        const hasInicio = dtaDetail && dtaDetail.inicioTransito;
        const isDone = opStatus === "FINALIZADO" || !!hasConclusao;
        const isActive = ["DESTINO", "CARGA NO DESTINO"].includes(opStatus) || !!hasInicio;

        let trackingText = "Planejamento rodoviário aguardando liberação fiscal no destino.";
        if (hasConclusao) {
          trackingText = `Trânsito finalizado! Carga descarregada no importador em ${dtaDetail.conclusaoTransito}.`;
        } else if (hasInicio) {
          trackingText = `Carga em trânsito rodoviário iniciado desde ${dtaDetail.inicioTransito}! Entrega iminente.`;
        } else if (isActive) {
          trackingText = "Liberação aduaneira recebida. Iniciando carregamento no terminal para transporte rodoviário.";
        }

        return {
          status: isDone ? "completed" : isActive ? "active" : "pending",
          title: "Remoção DTA / Rodoviário",
          desc: trackingText,
          date: dtaDetail 
            ? `${dtaDetail.inicioTransito ? `Início: ${dtaDetail.inicioTransito}` : ""} ${dtaDetail.conclusaoTransito ? `| Conclusão: ${dtaDetail.conclusaoTransito}` : ""}`.trim() 
            : undefined
        };
      }
      default:
        return { status: "pending", title: "", desc: "" };
    }
  };

  return (
    <div className="space-y-6">
      
      {/* PAINEL DE RASTREAMENTO MULTIMODAL DE CARGAS INTERATIVO */}
      <div className="bg-gradient-to-r from-slate-900/80 via-blue-950/20 to-slate-900/80 border border-white/10 rounded-3xl p-5 md:p-6 backdrop-blur-xl shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 text-left">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Compass className="h-5 w-5 text-blue-500 animate-spin-slow" />
              <span>Rastreamento Integrado de Carga (Intermodal)</span>
            </h2>
            <p className="text-xs text-slate-400">
              Consulte posicionamento aéreo real via <span className="text-blue-400 font-semibold font-mono">Master MAWB</span> ou marítimo via <span className="text-blue-400 font-semibold font-mono">MBL</span>, <span className="text-blue-400 font-semibold font-mono">Booking</span> ou <span className="text-blue-400 font-semibold font-mono">Nº de Contêiner</span>.
            </p>
          </div>
          
          {/* Quick Stats of trackable items */}
          <div className="flex flex-wrap gap-2 text-[10px] font-mono">
            <span className="bg-slate-950/60 border border-white/5 text-slate-400 px-2.5 py-1 rounded-lg">
              Aéreo: MAWB
            </span>
            <span className="bg-slate-950/60 border border-white/5 text-slate-400 px-2.5 py-1 rounded-lg">
              Marítimo: MBL / Booking / Contêiner
            </span>
          </div>
        </div>

        {/* Input & Examples search */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8 relative text-left">
            <Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={trackNumber}
              onChange={(e) => setTrackNumber(e.target.value)}
              placeholder="Digite o número (Ex: MSK948123019 ou LA-MIA-00921 ou MSKU849201-4...)"
              className="w-full bg-slate-950/80 border border-white/10 text-white placeholder-slate-500 rounded-2xl py-3 pl-11 pr-10 text-xs focus:ring-2 focus:ring-blue-500/50 focus:outline-none transition-all font-semibold font-mono"
            />
            {trackNumber && (
              <button 
                onClick={() => setTrackNumber("")}
                className="absolute right-3.5 top-3.5 text-slate-400 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            )}
          </div>
          <div className="md:col-span-4 flex gap-2">
            <button
              onClick={() => {
                if (foundProcess) {
                  // Focus and select found process
                  setSelectedProcessId(foundProcess.id);
                  // clear filters to let it show up
                  setModalFilter("ALL");
                  setStatusFilter("ALL");
                  setSearchTerm("");
                }
              }}
              disabled={!foundProcess}
              className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold py-3 px-4 rounded-2xl cursor-pointer transition shadow-lg flex items-center justify-center gap-1.5"
            >
              <Compass className="h-4 w-4" />
              <span>Rastrear Carga</span>
            </button>
          </div>
        </div>

        {/* Quick Suggestion Tags */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-left">
          <span className="text-[10px] text-slate-500 font-bold uppercase font-mono">Exemplos de Rastreio:</span>
          <button
            onClick={() => setTrackNumber("045-9840291-8")}
            className="bg-slate-950 hover:bg-slate-900 border border-white/10 hover:border-blue-500/60 text-slate-300 hover:text-white px-2.5 py-1 rounded-lg text-[9px] font-mono transition cursor-pointer"
          >
            ✈️ MAWB Aéreo Latam (045-9840291-8)
          </button>
          <button
            onClick={() => setTrackNumber("MSKU849201-4")}
            className="bg-slate-950 hover:bg-slate-900 border border-white/10 hover:border-blue-500/60 text-slate-300 hover:text-white px-2.5 py-1 rounded-lg text-[9px] font-mono transition cursor-pointer"
          >
            🚢 Contêiner Maersk (MSKU849201-4)
          </button>
          <button
            onClick={() => setTrackNumber("MSC-GEN-2049")}
            className="bg-slate-950 hover:bg-slate-900 border border-white/10 hover:border-blue-500/60 text-slate-300 hover:text-white px-2.5 py-1 rounded-lg text-[9px] font-mono transition cursor-pointer"
          >
            🚢 Reserva MSC (MSC-GEN-2049)
          </button>
          <button
            onClick={() => setTrackNumber("MSCUA109842")}
            className="bg-slate-950 hover:bg-slate-900 border border-white/10 hover:border-blue-500/60 text-slate-300 hover:text-white px-2.5 py-1 rounded-lg text-[9px] font-mono transition cursor-pointer"
          >
            🚢 MBL Marítimo (MSCUA109842)
          </button>
        </div>

        {/* Dynamic tracking output block */}
        {trackNumber && (
          <div className="mt-5 border-t border-white/5 pt-5 animate-in fade-in duration-300 text-left">
            {foundProcess ? (
              <div className="bg-slate-950/40 border border-emerald-500/20 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/30 text-emerald-400 mt-1 shrink-0">
                    {foundProcess.modal === ModalType.AIR ? <Plane className="h-5 w-5 animate-pulse" /> : <Ship className="h-5 w-5 animate-pulse" />}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black text-white font-mono">{foundProcess.id}</span>
                      <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider uppercase bg-emerald-950/40 text-emerald-400 border border-emerald-900/30">
                        Carga Localizada 🟢
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">({foundProcess.modal === ModalType.AIR ? "Aéreo Integrado" : "Marítimo Intermodal"})</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-200">
                      Cliente: {foundProcess.client} | {foundProcess.originIata} ({getIataDetails(foundProcess.originIata)?.city}) ➔ {foundProcess.destIata} ({getIataDetails(foundProcess.destIata)?.city})
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-1 pt-1.5 text-[10px] font-mono text-slate-400">
                      <div><span className="block font-bold text-slate-500 uppercase text-[9px]">Master MBL/MAWB:</span> <span className="text-white text-xs font-bold font-mono">{foundProcess.mawbMbl || "N/A"}</span></div>
                      <div><span className="block font-bold text-slate-500 uppercase text-[9px]">Reserva / Booking:</span> <span className="text-white text-xs font-bold font-mono">{foundProcess.bookingReference || "N/A"}</span></div>
                      <div><span className="block font-bold text-slate-500 uppercase text-[9px]">Nº Contêiner:</span> <span className="text-white text-xs font-bold font-mono">{foundProcess.containerNumber || "N/A"}</span></div>
                      <div><span className="block font-bold text-slate-500 uppercase text-[9px]">Operador Armador:</span> <span className="text-white text-xs font-bold">{foundProcess.carrier || "N/A"}</span></div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-stretch md:items-end gap-2.5 shrink-0">
                  <div className="text-right">
                    <span className="text-[9px] text-slate-500 uppercase font-mono font-bold block">Status Operacional</span>
                    <span className="text-xs font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-900/30 px-2 py-0.5 rounded-md inline-block uppercase font-mono tracking-wider mt-0.5">
                      {foundProcess.statusOperacional || "BOOKING"}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedProcessId(foundProcess.id);
                      setModalFilter("ALL");
                      setStatusFilter("ALL");
                      setSearchTerm(foundProcess.id);
                    }}
                    className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-2 px-3.5 rounded-xl cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition shadow-md flex items-center justify-center gap-1.5"
                  >
                    <span>Focar na Linha do Tempo</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-slate-950/40 border border-red-500/20 rounded-2xl p-4 flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-slate-200">Trânsito Não Encontrado</h4>
                  <p className="text-[11px] text-slate-400">
                    Não encontramos nenhuma carga correspondente ao termo <span className="text-red-400 font-mono font-bold">"{trackNumber}"</span>. Certifique-se de que o número digitado está completo ou clique em um dos atalhos sugeridos acima para simular.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* LEFT COLUMN: Processes Grid List */}
      <div className="lg:col-span-5 space-y-4">
        
        {/* Filters Panel */}
        <div className="relative z-40 bg-slate-900/60 border border-white/10 rounded-2xl p-4 backdrop-blur-xl">
          <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-3">Filtrar Cargas Ativas</h3>
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar ID, cliente, reserva..."
                className="w-full bg-slate-950/60 border border-white/5 text-white placeholder-slate-500 rounded-xl py-2 pl-9 pr-4 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none transition-all"
              />
            </div>

            <div className="flex bg-slate-950/60 border border-white/5 rounded-xl p-0.5">
              <button
                onClick={() => setModalFilter("ALL")}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  modalFilter === "ALL" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                Todos
              </button>
              <button
                onClick={() => setModalFilter(ModalType.SEA)}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  modalFilter === ModalType.SEA ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                Marítimo (SEA)
              </button>
              <button
                onClick={() => setModalFilter(ModalType.AIR)}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  modalFilter === ModalType.AIR ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                Aéreo (AIR)
              </button>
            </div>

            <div className="relative flex-1 z-30">
              <button
                onClick={() => setIsOpenStatusDropdown(!isOpenStatusDropdown)}
                className="flex items-center justify-between w-full bg-slate-950/60 border border-white/5 rounded-xl p-2 px-3 text-xs font-semibold text-white hover:bg-slate-900/60 transition cursor-pointer"
              >
                <div className="flex items-center gap-1.5 truncate">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Status:</span>
                  <span className="truncate text-slate-200">
                    {statusFilter.length === 0
                      ? "Todos"
                      : statusFilter.length === 1
                      ? statusFilter[0]
                      : `${statusFilter.length} Sel.`}
                  </span>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </button>

              {isOpenStatusDropdown && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsOpenStatusDropdown(false)}
                  />
                  <div className="absolute right-0 left-0 mt-1.5 rounded-xl border border-slate-800 bg-slate-950 p-2.5 shadow-2xl z-50 space-y-1">
                    <button
                      onClick={() => {
                        setStatusFilter([]);
                      }}
                      className="flex items-center justify-between w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800 transition cursor-pointer"
                    >
                      <span>Todos os Status</span>
                      {statusFilter.length === 0 && <Check className="h-3 w-3 text-indigo-400" />}
                    </button>
                    <div className="border-t border-slate-800/60 my-1" />
                    <div className="max-h-40 overflow-y-auto space-y-0.5 pr-1">
                      {allOperationalStatuses.map((st) => {
                        const isChecked = statusFilter.includes(st);
                        return (
                          <label
                            key={st}
                            className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer transition select-none"
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  setStatusFilter(statusFilter.filter((item) => item !== st));
                                } else {
                                  setStatusFilter([...statusFilter, st]);
                                }
                              }}
                              className="rounded border-slate-800 text-indigo-600 focus:ring-indigo-500/20 bg-slate-900 h-3.5 w-3.5"
                            />
                            <span className="truncate">{st}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Process Cards List */}
        <div className="space-y-2 max-h-[62vh] overflow-y-auto pr-1">
          {filteredProcesses.map((p) => {
            const isSelected = selectedProcessId === p.id;
            const isAir = p.modal === ModalType.AIR;
            const opStatus = p.statusOperacional || "BOOKING";

            // Calculate percentage of progress completed
            let progressPct = 20;
            if (p.coletaCarga) progressPct += 20;
            if (!["BOOKING", "AGUARDANDO SI"].includes(opStatus)) progressPct += 20;
            if (["TRANSITO ADUANEIRO", "DESTINO", "CARGA NO DESTINO", "FINALIZADO"].includes(opStatus)) progressPct += 20;
            if (["DESTINO", "CARGA NO DESTINO", "FINALIZADO"].includes(opStatus)) progressPct += 20;
            if (opStatus === "FINALIZADO") progressPct = 100;

            return (
              <div
                key={p.id}
                onClick={() => setSelectedProcessId(p.id)}
                className={`p-4 rounded-2xl border transition duration-300 cursor-pointer text-left select-none relative overflow-hidden backdrop-blur-md ${
                  isSelected 
                    ? "bg-blue-600/10 border-blue-500 shadow-[0_4px_25px_rgba(59,130,246,0.15)]" 
                    : "bg-slate-900/40 border-white/5 hover:border-slate-800 hover:bg-slate-900/60"
                }`}
              >
                
                {/* Active Indicator bar */}
                {isSelected && (
                  <div className="absolute top-0 left-0 bottom-0 w-1 bg-blue-500" />
                )}

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-slate-200">{p.id}</span>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider ${
                      isAir ? "bg-fuchsia-950/40 text-fuchsia-400 border border-fuchsia-900/30" : "bg-cyan-950/40 text-cyan-400 border border-cyan-900/30"
                    }`}>
                      {p.modal}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">{p.eta ? `ETA: ${p.eta}` : ""}</span>
                </div>

                <h4 className="text-xs font-bold text-white mt-2.5 truncate">{p.client}</h4>
                <p className="text-[10px] text-slate-450 truncate mt-1">Shipper: {p.shipper}</p>

                {/* Progress bar and numeric tracking */}
                <div className="mt-3.5 space-y-1">
                  <div className="flex justify-between text-[9px] font-mono text-slate-500">
                    <span className="uppercase text-indigo-400 font-bold">{p.statusOperacional || "BOOKING"}</span>
                    <span>{progressPct}% Concluído</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        progressPct === 100 
                          ? "bg-emerald-500" 
                          : progressPct >= 60 
                            ? "bg-blue-500" 
                            : "bg-indigo-505 bg-indigo-500"
                      }`} 
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {/* DTA flag pill inside */}
                {(p.possuiDta || p.possuiEntregaRodo) && (
                  <div className="mt-2.5 flex items-center gap-1 text-[9px] bg-teal-500/10 border border-teal-500/20 text-teal-400 px-2 py-0.5 rounded-md w-fit font-bold font-mono uppercase">
                    <Truck className="h-3 w-3 shrink-0" />
                    <span>DTA / Rodo</span>
                  </div>
                )}

              </div>
            );
          })}

          {filteredProcesses.length === 0 && (
            <div className="text-center py-12 bg-slate-900/20 border border-white/5 rounded-2xl p-6">
              <Compass className="h-8 w-8 text-slate-600 mx-auto animate-spin mb-3" />
              <p className="text-xs text-slate-400 font-mono">Nenhuma carga correspondente encontrada.</p>
            </div>
          )}
        </div>

      </div>

      {/* RIGHT COLUMN: Step Visual Pipeline Board */}
      <div className="lg:col-span-7">
        {selectedProcess ? (
          <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 md:p-8 backdrop-blur-xl shadow-2xl relative text-left min-h-[50vh] flex flex-col justify-between">
            
            {/* Top branding summary */}
            <div className="border-b border-white/10 pb-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-mono font-bold tracking-widest text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 rounded-full">
                      Follow Up Status Visual
                    </span>
                    <span className="text-xs font-mono text-slate-500 font-bold">{selectedProcess.proposalId}</span>
                  </div>
                  <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
                    {selectedProcess.id}
                  </h2>
                  <p className="text-sm font-semibold text-slate-300">{selectedProcess.client}</p>
                </div>

                {/* Modal badges */}
                <div className="bg-slate-950/60 border border-white/5 rounded-2xl py-3 px-5 flex items-center gap-3 w-fit shrink-0">
                  {selectedProcess.modal === ModalType.AIR ? (
                    <div className="bg-fuchsia-500/10 p-2 rounded-xl border border-fuchsia-500/25">
                      <Plane className="h-5 w-5 text-fuchsia-400" />
                    </div>
                  ) : (
                    <div className="bg-cyan-500/10 p-2 rounded-xl border border-cyan-500/25">
                      <Ship className="h-5 w-5 text-cyan-400" />
                    </div>
                  )}
                  <div>
                    <span className="text-[10px] text-slate-450 uppercase block font-bold font-mono">Modal de Frete</span>
                    <span className="text-xs text-white font-bold">{selectedProcess.modal === ModalType.AIR ? "AÉREO (ALTA VELOCIDADE)" : "MARÍTIMO (LCL/FCL CONTAINER)"}</span>
                  </div>
                </div>
              </div>
              
              {/* Quick Route summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-3 border-t border-white/5">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold font-mono block uppercase">Origem</span>
                  <span className="text-sm font-bold text-white font-mono flex items-center gap-1.5 mt-0.5">
                    {selectedProcess.originIata}
                    {getIataDetails(selectedProcess.originIata) && (
                      <span className="text-[10px] text-slate-450 font-normal truncate max-w-[80px]">({getIataDetails(selectedProcess.originIata)?.city})</span>
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold font-mono block uppercase">Destino</span>
                  <span className="text-sm font-bold text-indigo-300 font-mono flex items-center gap-1.5 mt-0.5">
                    {selectedProcess.destIata}
                    {getIataDetails(selectedProcess.destIata) && (
                      <span className="text-[10px] text-slate-450 font-normal truncate max-w-[80px]">({getIataDetails(selectedProcess.destIata)?.city})</span>
                    )}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold font-mono block uppercase">Voo/Embarcação</span>
                  <span className="text-xs font-semibold text-slate-200 block truncate mt-0.5">{selectedProcess.vesselVoyage || "TBD"}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold font-mono block uppercase">Status Atual</span>
                  <span className="text-xs font-bold text-emerald-400 mt-0.5 bg-emerald-950/40 border border-emerald-990/40 border-emerald-900/40 px-2 py-0.5 rounded w-fit block uppercase font-mono tracking-wider">
                    {selectedProcess.statusOperacional || "BOOKING"}
                  </span>
                </div>
              </div>

            </div>

            {/* Stepper Pipeline */}
            <div className="py-8 space-y-8 flex-1">
              
              {/* Steps Rendering */}
              {[0, 1, 2, 3, 4].map((stepIdx) => {
                // If it is step 4 but process does not have DTA/Rodo, skip
                if (stepIdx === 4 && !selectedProcess.possuiDta && !selectedProcess.possuiEntregaRodo) {
                  return null;
                }

                const info = getStepStatus(selectedProcess, stepIdx);
                
                // Decide color coding based on step status
                let ringColor = "border-slate-800 bg-slate-950 text-slate-500";
                let iconColor = "text-slate-500";
                let lineBg = "bg-slate-850 bg-slate-800";
                
                if (info.status === "completed") {
                  ringColor = "border-emerald-500 bg-emerald-950/40 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.15)]";
                  iconColor = "text-emerald-400";
                  lineBg = "bg-emerald-500";
                } else if (info.status === "active") {
                  ringColor = "border-blue-500 bg-blue-950/40 text-blue-300 animate-pulse shadow-[0_0_15px_rgba(59,130,246,0.3)]";
                  iconColor = "text-blue-400";
                  lineBg = "bg-blue-500/40";
                }

                // Decide step Icon
                let iconNode = <Truck className="h-5 w-5" />;
                if (stepIdx === 1) {
                  iconNode = selectedProcess.modal === ModalType.AIR ? <Plane className="h-5 w-5" /> : <Ship className="h-5 w-5" />;
                } else if (stepIdx === 2) {
                  iconNode = <RefreshCw className={`h-5 w-5 ${info.status === "active" ? "animate-spin" : ""}`} />;
                } else if (stepIdx === 3) {
                  iconNode = <MapPin className="h-5 w-5" />;
                } else if (stepIdx === 4) {
                  iconNode = <Truck className="h-5 w-5" />;
                }

                return (
                  <div key={stepIdx} className="relative flex gap-6 group">
                    
                    {/* Connecting line to next element */}
                    {stepIdx !== 4 && (stepIdx !== 3 || (selectedProcess.possuiDta || selectedProcess.possuiEntregaRodo)) && (
                      <div className={`absolute top-10 left-[21px] w-[2px] h-12 z-0 ${lineBg}`} />
                    )}

                    {/* Left Icon circle */}
                    <div className={`relative z-10 shrink-0 w-11 h-11 rounded-full border-2 flex items-center justify-center transition duration-350 ${ringColor}`}>
                      {info.status === "completed" ? (
                        <div className="absolute -top-1.5 -right-1.5 bg-emerald-600 rounded-full p-0.5 border border-slate-900">
                          <Check className="h-2.5 w-2.5 text-white" />
                        </div>
                      ) : null}
                      {iconNode}
                    </div>

                    {/* Text Details */}
                    <div className="space-y-1 text-left flex-1">
                      <div className="flex items-center justify-between gap-4">
                        <h4 className={`text-sm font-bold tracking-tight transition ${
                          info.status === "completed" 
                            ? "text-slate-100" 
                            : info.status === "active" 
                              ? "text-blue-400 font-extrabold" 
                              : "text-slate-500"
                        }`}>
                          {info.title}
                        </h4>
                        
                        {info.date && (
                          <span className="text-[10px] font-mono text-slate-500 bg-slate-950 border border-white/5 py-0.5 px-2 rounded-md font-semibold shrink-0 uppercase">
                            {info.date}
                          </span>
                        )}
                      </div>
                      <p className={`text-xs transition ${
                        info.status === "completed" 
                          ? "text-slate-400 leading-relaxed" 
                          : info.status === "active" 
                            ? "text-slate-300 leading-relaxed" 
                            : "text-slate-600 font-medium"
                      }`}>
                        {info.desc}
                      </p>
                    </div>

                  </div>
                );
              })}

            </div>

            {/* Bottom auxiliary meta detail */}
            <div className="border-t border-white/5 pt-4 mt-4 flex justify-between items-center text-[10px] font-mono text-slate-500">
              <span className="flex items-center gap-1">
                <Lock className="h-3.5 w-3.5" /> Analista Responsável: <span className="font-bold text-slate-400">{selectedProcess.responsible || "Flávio Dutra"}</span>
              </span>
              <span>Último Status: {selectedProcess.statusOperacional}</span>
            </div>

          </div>
        ) : (
          <div className="bg-slate-900/40 border border-white/5 rounded-3xl p-12 text-center h-full flex flex-col items-center justify-center text-slate-500 select-none backdrop-blur-xl">
            <Compass className="h-12 w-12 text-slate-700 animate-spin mb-4" />
            <h3 className="text-base font-bold text-slate-300">Nenhuma Carga Selecionada</h3>
            <p className="text-xs text-slate-500 max-w-sm mt-1">Selecione uma das cargas listadas no painel lateral esquerdo para realizar a auditoria visual do status de rastreamento do trânsito.</p>
          </div>
        )}
      </div>

    </div>
    </div>
  );
}
