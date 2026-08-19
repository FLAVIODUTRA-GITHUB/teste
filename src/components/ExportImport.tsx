/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from "react";
import { Download, Upload, FileSpreadsheet, FileJson, Check, AlertCircle } from "lucide-react";
import { SpreadsheetState } from "../types";

interface ExportImportProps {
  state: SpreadsheetState;
  onRestoreState: (state: SpreadsheetState) => void;
}

export default function ExportImport({ state, onRestoreState }: ExportImportProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleExportCSV = () => {
    try {
      // Create a CSV string containing the main process list
      const headers = [
        "Processo_ID",
        "Proposta",
        "Cliente",
        "Shipper",
        "Agente",
        "Armador_Coloader",
        "Modal",
        "Envio_SI",
        "Coleta_Carga",
        "Draft_Status",
        "Booking_Ref",
        "MAWB_MBL",
        "HAWB_HBL",
        "Container",
        "Origem_IATA",
        "Destino_IATA",
        "ETD",
        "ETA",
        "CCT_Transmitido",
        "Possui_DTA",
        "Possui_Seguro",
        "Navio_Voo",
        "Incoterm",
        "Descricao_Carga"
      ];

      const rows = state.processes.map((p) => [
        p.id,
        p.proposalId,
        `"${p.client.replace(/"/g, '""')}"`,
        `"${p.shipper.replace(/"/g, '""')}"`,
        `"${p.agent.replace(/"/g, '""')}"`,
        `"${p.carrier.replace(/"/g, '""')}"`,
        p.modal,
        p.shippingInstructionsDate,
        p.coletaCarga ? "Sim" : "Não",
        p.draftStatus,
        p.bookingReference,
        p.mawbMbl,
        p.hawbHbl,
        p.containerNumber,
        p.originIata,
        p.destIata,
        p.etd,
        p.eta,
        p.cctCeMercante ? "Sim" : "Não",
        p.possuiDta ? "Sim" : "Não",
        p.possuiSeguro ? "Sim" : "Não",
        `"${p.vesselVoyage.replace(/"/g, '""')}"`,
        p.incoterm,
        `"${p.cargoDescription.replace(/"/g, '""')}"`
      ]);

      const csvContent =
        "data:text/csv;charset=utf-8,\uFEFF" +
        [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\n");

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `follow_up_importacao_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      triggerSuccess("Planilha exportada com sucesso em formato CSV (Separador Ponto e Vírgula)!");
    } catch (e) {
      triggerError("Erro ao exportar a planilha CSV.");
    }
  };

  const handleExportBackupJSON = () => {
    try {
      const dataStr = JSON.stringify(state, null, 2);
      const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(dataStr);

      const link = document.createElement("a");
      link.setAttribute("href", dataUri);
      link.setAttribute("download", `BKP_FOLLOW_UP_${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      triggerSuccess("Backup integral exportado em formato JSON!");
    } catch (e) {
      triggerError("Erro ao exportar arquivo de backup.");
    }
  };

  const handleImportBackupJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        
        // Basic schema checks to prevent crashes
        if (Array.isArray(parsed.processes)) {
          onRestoreState(parsed);
          triggerSuccess("Backup restaurado e sincronizado com sucesso nas 5 abas!");
        } else {
          triggerError("O arquivo JSON não condiz com o formato compatível.");
        }
      } catch (err) {
        triggerError("Falha na interpretação/leitura do arquivo JSON.");
      }
    };
    reader.readAsText(file);
  };

  const triggerSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setErrorMsg("");
    setTimeout(() => setSuccessMsg(""), 4000);
  };

  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    setSuccessMsg("");
    setTimeout(() => setErrorMsg(""), 4000);
  };

  return (
    <div id="export-import-container" className="bg-slate-900 border border-slate-850 rounded-xl p-5 text-white flex flex-col sm:flex-row shadow-lg sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <h4 className="text-sm font-bold flex items-center gap-1.5 text-slate-100">
          <FileSpreadsheet className="h-4.5 w-4.5 text-indigo-400" />
          Exportação e Backups
        </h4>
        <p className="text-xs text-slate-400">
          Gere arquivos prontos para carregar no Excel, Google Sheets, ou salve backup local da plataforma.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 py-2 px-3.5 bg-indigo-600/10 hover:bg-indigo-650/40 text-indigo-200 border border-indigo-500/20 text-xs font-bold rounded-lg cursor-pointer transition shadow-sm"
        >
          <FileSpreadsheet className="h-4 w-4" /> Exportar para Excel / Sheets (CSV)
        </button>

        <button
          onClick={handleExportBackupJSON}
          className="flex items-center gap-1.5 py-2 px-3.5 bg-slate-800 hover:bg-slate-705 text-slate-200 border border-slate-750 text-xs font-bold rounded-lg cursor-pointer transition"
        >
          <FileJson className="h-4 w-4 text-amber-400" /> Exportar Backup (JSON)
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 py-2 px-3.5 bg-slate-800 hover:bg-slate-705 text-slate-200 border border-slate-750 text-xs font-bold rounded-lg cursor-pointer transition"
        >
          <Upload className="h-4 w-4 text-teal-400" /> Restaurar Backup
        </button>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImportBackupJSON}
          accept=".json"
          className="hidden"
        />
      </div>

      {/* Floating Status Banners */}
      {(successMsg || errorMsg) && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl shadow-2xl max-w-sm animate-bounce text-xs font-bold flex items-center gap-2 border">
          {successMsg && (
            <div className="bg-emerald-900 border-emerald-500/50 text-emerald-100 flex items-center gap-2 p-2.5 rounded-lg">
              <Check className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="bg-red-950 border-red-500/50 text-red-100 flex items-center gap-2 p-2.5 rounded-lg">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
