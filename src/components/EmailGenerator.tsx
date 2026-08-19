/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { ImpProcess } from "../types";
import { getIataDetails } from "../iataCodes";
import { Copy, Mail, Check, AlertCircle, Edit, Save } from "lucide-react";

interface EmailGeneratorProps {
  processes: ImpProcess[];
  selectedProcessId?: string;
  onSelectProcessId?: (id: string) => void;
}

export default function EmailGenerator({
  processes,
  selectedProcessId,
  onSelectProcessId,
}: EmailGeneratorProps) {
  const [activeTemplate, setActiveTemplate] = useState<"SI_CLIENTE" | "APROVACAO_DRAFT" | "CONFIRMACAO_RESERVA">("CONFIRMACAO_RESERVA");
  const [copied, setCopied] = useState(false);
  const [currentProcessId, setCurrentProcessId] = useState<string>("");
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState("");

  const [agentName, setAgentName] = useState("Equipe de Operações");
  const [companyName, setCompanyName] = useState("CSK Logística");

  // Sync with prop from spreadsheet selection
  useEffect(() => {
    if (selectedProcessId) {
      setCurrentProcessId(selectedProcessId);
    } else if (processes.length > 0 && !currentProcessId) {
      setCurrentProcessId(processes[0].id);
    }
  }, [selectedProcessId, processes, currentProcessId]);

  const selectedProcess = processes.find((p) => p.id === currentProcessId) || processes[0];

  const generateEmailText = () => {
    if (!selectedProcess) return "Nenhum processo selecionado para gerar o e-mail.";

    const origin = getIataDetails(selectedProcess.originIata);
    const dest = getIataDetails(selectedProcess.destIata);

    const originStr = origin
      ? `${selectedProcess.originIata} - ${origin.city} (${origin.country})`
      : selectedProcess.originIata;
    const destStr = dest
      ? `${selectedProcess.destIata} - ${dest.city} (${dest.country})`
      : selectedProcess.destIata;

    switch (activeTemplate) {
      case "SI_CLIENTE":
        return `Prezado Cliente,
 
Gostaríamos de agradecer pela confiança e pelo fechamento da proposta — é um prazer iniciarmos essa operação com vocês! 🤝 
 
Para darmos sequência aos procedimentos iniciais, pedimos, por gentileza, o apoio com as informações e documentos abaixo:
•\tNCM
•\tDescrição da mercadoria
•\tInvoice
•\tPacking list
 
Segue abaixo os dados do agente:
Agente de Carga: ${selectedProcess.agent}
E-mail / Contatos: operacoes@${selectedProcess.agent.toLowerCase().replace(/\s+/g, "")}.com.br
Referência do Processo: ${selectedProcess.id}
Proposta Comercial: ${selectedProcess.proposalId}

Permanecemos à disposição para dar o melhor suporte ao seu embarque.

Atenciosamente,
${agentName}
${companyName}`;

      case "APROVACAO_DRAFT":
        return `Prezado Cliente,

Encaminhamos, em anexo, o draft do ${selectedProcess.modal === "AIR" ? "HAWB" : "HBL"} correspondente ao processo ${selectedProcess.id} para conferência e aprovação.

Solicitamos, por gentileza, verificar atentamente as seguintes informações:
•\tDados do Shipper: ${selectedProcess.shipper}
•\tConsignee: ${selectedProcess.client} (Verificar se o CNPJ de faturamento está correto)
•\tDescrição da mercadoria + NCM: ${selectedProcess.cargoDescription || "Conforme Invoice"}
•\tQuantidade de volumes, tipo de embalagem, peso bruto e cubagem
•\tAeroporto/Porto de origem e destino: ${originStr} para ${destStr}
•\tDados do booking e voo / Navio: ${selectedProcess.vesselVoyage || "Pendente"}
•\tCondições de frete e demais observações aplicáveis (Incoterm: ${selectedProcess.incoterm})
 
Pedimos especial atenção, pois após a aprovação o documento seguirá para emissão final, não sendo possível realizar alterações sem impacto em prazo e custos adicionais na alfândega brasileira.

Para cumprimento do cronograma operacional, solicitamos o retorno com a aprovação ou ajustes necessários até hoje às 17h30.

Permanecemos à disposição para quaisquer esclarecimentos.

Atenciosamente,
${agentName}
${companyName}`;

      case "CONFIRMACAO_RESERVA":
        return `Prezado(a) ${selectedProcess.client},

Temos o prazer de confirmar a reserva do seu embarque de importação.

Detalhes do Embarque:
•\tID de Processo: ${selectedProcess.id}
•\tModal: ${selectedProcess.modal === "AIR" ? "AÉREO ✈️" : "MARÍTIMO 🚢"}
•\tFornecedor (Shipper): ${selectedProcess.shipper}
•\tOrigem: ${originStr}
•\tDestino: ${destStr}
•\tPrevisão de Embarque (ETD): ${selectedProcess.etd}
•\tPrevisão de Chegada (ETA): ${selectedProcess.eta}
•\tArmador / Companhia Aérea: ${selectedProcess.carrier}
•\tNome do Navio e Viagem / Voo: ${selectedProcess.vesselVoyage || "A confirmar"}
•\tNúmero do Container: ${selectedProcess.containerNumber || "N/A"}

Detalhes da Carga:
•\tDescrição da Carga: ${selectedProcess.cargoDescription || "Insumos Industriais"}
•\tIncoterm: ${selectedProcess.incoterm}
•\tReferência da Reserva (Booking): ${selectedProcess.bookingReference || "A confirmar"}

O embarque encontra-se programado conforme reserva confirmada. Manteremos você informado sobre a disponibilidade da carga, confirmação de embarque e status da chegada no Brasil.

Caso necessite de informações adicionais, permanecemos à disposição.

Atenciosamente,
${agentName}
${companyName}`;
      default:
        return "";
    }
  };

  // Update edited text when changing template or process
  useEffect(() => {
    setEditedText(generateEmailText());
    setIsEditing(false);
  }, [activeTemplate, currentProcessId, agentName, companyName, selectedProcessId]);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(editedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openMailClient = () => {
    const subjectMap = {
      SI_CLIENTE: `Follow-up Início de Processo | ${selectedProcess?.id || ""} - ${selectedProcess?.client || ""}`,
      APROVACAO_DRAFT: `SOLICITAÇÃO DE APROVAÇÃO DRAFT | ${selectedProcess?.id || ""} (${selectedProcess?.hawbHbl || "HBL/HAWB"})`,
      CONFIRMACAO_RESERVA: `CONFIRMAÇÃO DE EMBARQUE / RESERVA | Ref: ${selectedProcess?.id || ""} - ${selectedProcess?.client || ""}`,
    };
    const subject = encodeURIComponent(subjectMap[activeTemplate]);
    const body = encodeURIComponent(editedText);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  return (
    <div id="email-generator-container" className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white/5 border border-white/10 rounded-3xl p-6 text-white shadow-2xl backdrop-blur-md">
      
      {/* Left Settings Panel */}
      <div id="email-settings-panel" className="lg:col-span-4 space-y-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Mail className="h-5 w-5 text-blue-400" />
            Automatização de Notificações
          </h2>
          <p className="text-xs text-slate-400 mt-1 font-medium">
            Gere contatos estruturados utilizando os dados reais do follow-up.
          </p>
        </div>

        {/* Process Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-300">
            Selecionar Processo Ativo
          </label>
          <select
            id="email-process-select"
            value={currentProcessId}
            onChange={(e) => {
              setCurrentProcessId(e.target.value);
              if (onSelectProcessId) onSelectProcessId(e.target.value);
            }}
            className="w-full bg-slate-950/40 border border-white/10 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-slate-200"
          >
            {processes.map((p) => (
              <option key={p.id} value={p.id} className="bg-slate-900">
                {p.id} - {p.client.substring(0, 20)} ({p.modal})
              </option>
            ))}
          </select>
        </div>

        {/* Signature Customize */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400">
              Operador
            </label>
            <input
              type="text"
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              className="w-full bg-slate-950/40 border border-white/10 rounded-xl py-1.5 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-200"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400">
              Empresa
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full bg-slate-950/40 border border-white/10 rounded-xl py-1.5 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-200"
            />
          </div>
        </div>

        {/* Templates selector tags */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-300">
            Modelos de E-mail
          </label>
          <div className="flex flex-col gap-2">
            <button
              id="template-btn-confirmation"
              onClick={() => setActiveTemplate("CONFIRMACAO_RESERVA")}
              className={`text-left w-full px-4 py-3 rounded-xl text-xs font-semibold transition duration-200 border ${
                activeTemplate === "CONFIRMACAO_RESERVA"
                  ? "bg-blue-600/20 border-blue-500 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.15)]"
                  : "bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300"
              }`}
            >
              <div className="font-bold text-sm">Confirmação de Reserva</div>
              <span className="text-[10px] text-slate-402 opacity-80">Envia o booking e prazos contratuais de ETD/ETA</span>
            </button>

            <button
              id="template-btn-draft"
              onClick={() => setActiveTemplate("APROVACAO_DRAFT")}
              className={`text-left w-full px-4 py-3 rounded-xl text-xs font-semibold transition duration-200 border ${
                activeTemplate === "APROVACAO_DRAFT"
                  ? "bg-blue-600/20 border-blue-500 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.15)]"
                  : "bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300"
              }`}
            >
              <div className="font-bold text-sm">Solicitação de Aprovação Draft</div>
              <span className="text-[10px] text-slate-402 opacity-80">Solicita validação das informações do Draft MBL/HBL</span>
            </button>

            <button
              id="template-btn-si"
              onClick={() => setActiveTemplate("SI_CLIENTE")}
              className={`text-left w-full px-4 py-3 rounded-xl text-xs font-semibold transition duration-200 border ${
                activeTemplate === "SI_CLIENTE"
                  ? "bg-blue-600/20 border-blue-500 text-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.15)]"
                  : "bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300"
              }`}
            >
              <div className="font-bold text-sm">Instruções de Embarque (SI)</div>
              <span className="text-[10px] text-slate-402 opacity-80">Primeiro contato e check dos documentos regulatórios</span>
            </button>
          </div>
        </div>

        {/* Dynamic Context Check */}
        {selectedProcess && (
          <div className="p-4 bg-white/5 border border-white/10 rounded-2xl text-xs space-y-1.5 backdrop-blur-sm">
            <span className="font-bold text-blue-400 block mb-1">🔍 Variáveis Injetadas:</span>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[11px] text-slate-300">
              <div>Ref: <span className="text-white font-bold">{selectedProcess.id}</span></div>
              <div>Modal: <span className="text-white font-bold">{selectedProcess.modal}</span></div>
              <div>ETA: <span className="text-white font-bold">{selectedProcess.eta}</span></div>
              <div>Incoterm: <span className="text-white font-bold">{selectedProcess.incoterm}</span></div>
              <div className="col-span-2 truncate">Origem: <span className="text-white">{selectedProcess.originIata}</span></div>
              <div className="col-span-2 truncate">Destino: <span className="text-white">{selectedProcess.destIata}</span></div>
            </div>
          </div>
        )}
      </div>

      {/* Right Live Preview / Edit Container */}
      <div id="email-preview-container" className="lg:col-span-8 flex flex-col h-full min-h-[480px]">
        <div className="flex border border-white/10 bg-slate-950/40 rounded-t-2xl p-3.5 justify-between items-center gap-4 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
            <div className="h-2.5 w-2.5 rounded-full bg-yellow-400/80" />
            <div className="h-2.5 w-2.5 rounded-full bg-green-400/80" />
            <span className="text-xs text-slate-300 font-mono ml-2">Visualização do Comunicado</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-200 rounded-xl text-xs font-semibold cursor-pointer transition border border-white/10"
            >
              {isEditing ? (
                <>
                  <Save className="h-3 w-3 text-emerald-400" /> Salvar Edição
                </>
              ) : (
                <>
                  <Edit className="h-3 w-3" /> Editar Manual
                </>
              )}
            </button>
            <button
              onClick={copyToClipboard}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition duration-250 cursor-pointer ${
                copied
                  ? "bg-emerald-600 text-white"
                  : "bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_15px_rgba(59,130,246,0.35)]"
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Copiado!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copiar Texto
                </>
              )}
            </button>
            <button
              onClick={openMailClient}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-200 rounded-xl text-xs font-semibold cursor-pointer transition border border-white/10"
            >
              <Mail className="h-3.5 w-3.5 text-blue-400" /> Enviar e-mail
            </button>
          </div>
        </div>

        <div className="flex-1 flex flex-col border-x border-b border-white/10 bg-slate-950/40 rounded-b-2xl p-4 overflow-hidden relative backdrop-blur-sm shadow-xl">
          {isEditing ? (
            <textarea
              id="raw-email-textarea"
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              className="w-full flex-1 min-h-[350px] bg-slate-950/50 border border-white/10 rounded-xl p-3 font-mono text-sm leading-relaxed text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none h-full"
            />
          ) : (
            <pre className="w-full flex-1 min-h-[350px] bg-slate-950/30 border border-white/10 rounded-xl p-4 font-mono text-xs leading-relaxed text-slate-200 whitespace-pre-wrap overflow-y-auto block h-full">
              {editedText}
            </pre>
          )}
          <div className="absolute right-6 bottom-6 opacity-10 select-none pointer-events-none">
            <Mail className="h-28 w-28 text-blue-500" />
          </div>
        </div>

        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400 font-medium">
          <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
          <span>O corpo do e-mail é gerado em texto puro para que você possa copiar e colar direto no Outlook, Gmail ou seu sistema ERP.</span>
        </div>
      </div>

    </div>
  );
}
