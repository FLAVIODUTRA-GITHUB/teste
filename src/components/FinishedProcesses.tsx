import React, { useState, useMemo } from "react";
import { ImpProcess } from "../types";
import { CheckCircle2, Search, ArrowUpRight, TrendingUp, Ship, Plane } from "lucide-react";

interface FinishedProcessesProps {
  processes: ImpProcess[];
  onRecoverProcess: (id: string) => void;
}

export default function FinishedProcesses({
  processes,
  onRecoverProcess
}: FinishedProcessesProps) {
  const [term, setTerm] = useState("");

  const finishedList = useMemo(() => {
    return processes.filter(p => 
      p.statusOperacional === "FINALIZADO" || 
      p.statusOperacional === "CARGA NO DESTINO" || 
      p.statusOperacional === "CANCELADO PELO CLIENTE" ||
      p.statusOperacional === "CANCELADO"
    );
  }, [processes]);

  const filtered = useMemo(() => {
    if (!term) return finishedList;
    return finishedList.filter(p => 
      p.id.toLowerCase().includes(term.toLowerCase()) ||
      p.client.toLowerCase().includes(term.toLowerCase()) ||
      p.shipper.toLowerCase().includes(term.toLowerCase())
    );
  }, [finishedList, term]);

  return (
    <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md shadow-xl flex flex-col justify-between space-y-6 font-sans">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400" />
            Processos Concluídos ou Cancelados
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">
            Lista de processos que já concluíram o desembaraço/entrega rodoviária ou foram cancelados.
          </p>
        </div>

        <div className="relative w-72 shrink-0">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            placeholder="Buscar concluídos..."
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="w-full bg-slate-950/50 border border-white/10 rounded-xl py-2 pl-9 pr-4 text-xs text-white focus:ring-2 focus:ring-blue-500 placeholder:text-slate-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Grid List representation */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(p => {
             const isCancelled = p.statusOperacional.toLowerCase().includes("cancela");
             return (
               <div key={p.id} className="bg-slate-950/30 border border-white/5 hover:border-white/15 p-4 rounded-2xl flex flex-col justify-between space-y-4 transition">
                 <div className="flex items-center justify-between">
                   <div className="space-y-0.5">
                     <span className="font-mono text-xs font-bold text-slate-400 select-all">{p.id}</span>
                     <span className="text-[9px] font-bold uppercase block text-slate-500">PROPOSTA {p.proposalId}</span>
                   </div>

                   <span className={`px-2 py-0.5 rounded text-[9.5px] font-black uppercase text-center ${
                     isCancelled 
                       ? "bg-red-500/10 text-red-400 border border-red-500/20" 
                       : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                   }`}>
                     {p.statusOperacional}
                   </span>
                 </div>

                 <div className="space-y-1 text-slate-300 text-xs">
                   <div>Cliente: <strong className="text-white font-semibold">{p.client}</strong></div>
                   <div>Fornecedor: <span className="text-slate-400">{p.shipper}</span></div>
                   <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-450">
                     {p.modal === "AIR" ? <Plane className="h-3 w-3" /> : <Ship className="h-3 w-3" />}
                     <span>ROTA: {p.originIata} ➔ {p.destIata} • ETD {p.etd} • ETA {p.eta}</span>
                   </div>
                 </div>

                 <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                   <span className="text-[10.5px] italic text-slate-500">Incoterm: {p.incoterm || "FOB"}</span>
                   <button
                     onClick={() => onRecoverProcess(p.id)}
                     className="text-[10px] text-blue-400 hover:text-blue-300 font-extrabold flex items-center gap-0.5 hover:underline cursor-pointer"
                   >
                     Reabrir Processo <ArrowUpRight className="h-3.5 w-3.5" />
                   </button>
                 </div>
               </div>
             );
          })}
        </div>
      ) : (
        <div className="py-24 text-center text-slate-500 font-mono text-xs flex flex-col items-center justify-center space-y-3">
          <CheckCircle2 className="h-10 w-10 text-slate-600 bg-white/5 p-2.5 rounded-2xl" />
          <span>Nenhum processo finalizado ou cancelado no histórico.</span>
        </div>
      )}

      <div className="pt-4 border-t border-white/5 text-[10px] text-slate-500 font-mono flex items-center gap-2">
        <TrendingUp className="h-3.5 w-3.5" />
        <span>Todos os dados compactados continuam disponíveis para emissão de faturamento ou histórico retroativo.</span>
      </div>

    </div>
  );
}
