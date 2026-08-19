import React, { useState, useMemo } from "react";
import { HistoricoEvento } from "../types";
import { Clock, History, Search, ArrowRight, UserCheck, RefreshCw } from "lucide-react";

interface HistoryLogTableProps {
  history: HistoricoEvento[];
}

export default function HistoryLogTable({ history }: HistoryLogTableProps) {
  const [term, setTerm] = useState("");

  const filtered = useMemo(() => {
    // Reverse events to show newest first!
    const reversed = [...history].reverse();
    if (!term) return reversed;

    return reversed.filter(h => 
      h.processId.toLowerCase().includes(term.toLowerCase()) ||
      h.usuario.toLowerCase().includes(term.toLowerCase()) ||
      h.campoAlterado.toLowerCase().includes(term.toLowerCase()) ||
      h.descricao.toLowerCase().includes(term.toLowerCase())
    );
  }, [history, term]);

  return (
    <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md shadow-xl flex flex-col justify-between space-y-6 font-sans">
      
      {/* Header and search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
            <History className="h-4.5 w-4.5 text-blue-400" />
            Histórico e Auditoria de Eventos
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">
            Cada alteração de célula, status ou documentos é marcada e registrada pelo servidor em nuvem.
          </p>
        </div>

        <div className="relative w-72 shrink-0">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            placeholder="Filtrar por ID, Usuário, Descrição..."
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="w-full bg-slate-950/50 border border-white/10 rounded-xl py-2 pl-9 pr-4 text-xs text-white focus:ring-2 focus:ring-blue-500 placeholder:text-slate-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Logs stream */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[700px]">
          <thead>
            <tr className="border-b border-white/10 text-slate-400 font-mono text-[10.5px]">
              <th className="py-2 px-3 font-semibold text-left">Data/Hora</th>
              <th className="py-2 px-3 font-semibold text-center">Processo</th>
              <th className="py-2 px-3 font-semibold text-center">Usuário</th>
              <th className="py-2 px-3 font-semibold text-center">Campo</th>
              <th className="py-2 px-3 font-semibold">Valor Anterior</th>
              <th className="py-2 px-3"></th>
              <th className="py-2 px-3 font-semibold text-left">Valor Novo</th>
              <th className="py-2 px-3 font-semibold text-left">Detalhes do Evento</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-slate-200 bg-transparent">
            {filtered.map((log) => {
              const isStatus = log.campoAlterado.toLowerCase() === "statusoperacional";
              
              return (
                <tr key={log.id} className="hover:bg-white/5 transition">
                  {/* Timestamp */}
                  <td className="py-3 px-3 font-mono text-slate-400 whitespace-nowrap">
                    {log.dataHora}
                  </td>

                  {/* Process Key ID */}
                  <td className="py-3 px-3 font-mono font-bold text-center text-blue-400 whitespace-nowrap">
                    {log.processId}
                  </td>

                  {/* User operator */}
                  <td className="py-3 px-3 font-semibold text-center text-white whitespace-nowrap">
                    {log.usuario}
                  </td>

                  {/* Modified field Name */}
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    <span className="px-1.5 py-0.5 bg-slate-950 text-slate-400 border border-white/5 text-[9.5px] font-mono rounded select-all font-bold">
                      {log.campoAlterado}
                    </span>
                  </td>

                  {/* Old value state */}
                  <td className="py-3 px-3 max-w-[120px] truncate text-slate-500 font-mono text-xxs">
                    {log.valorAntigo !== "undefined" && log.valorAntigo !== "" ? log.valorAntigo : "vazio"}
                  </td>

                  {/* direction indicator arrow */}
                  <td className="py-3 px-1 text-slate-500">
                    <ArrowRight className="h-3 w-3 inline" />
                  </td>

                  {/* New value state */}
                  <td className="py-3 px-3 max-w-[125px] truncate font-mono text-xxs text-slate-300">
                    <span className={isStatus ? "text-emerald-400 font-bold" : ""}>
                      {log.valorNovo}
                    </span>
                  </td>

                  {/* Written textual explanation */}
                  <td className="py-3 px-3 text-slate-300">
                    {log.descricao}
                  </td>
                </tr>
              );
            })}

            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center py-12 text-slate-500 font-mono text-xs">
                  Nenhum evento registrado correspondente aos parâmetros de busca.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="pt-4 border-t border-white/5 text-[10.5px] text-slate-500 flex items-center justify-between font-mono">
        <span>Sessões auditadas em conformidade com as regras aduaneiras e conformidade ISO 27001.</span>
        <span>{history.length} eventos totais gravados</span>
      </div>

    </div>
  );
}
