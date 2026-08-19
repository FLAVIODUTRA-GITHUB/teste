import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

interface User {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "OPERADOR" | "CLIENTE";
  active: boolean;
  password?: string;
}

interface ImpProcess {
  id: string;
  proposalId: string;
  client: string;
  shipper: string;
  agent: string;
  carrier: string;
  modal: string;
  shippingInstructionsDate: string;
  coletaCarga: boolean;
  draftStatus: string;
  bookingReference: string;
  mawbMbl: string;
  hawbHbl: string;
  containerNumber: string;
  originIata: string;
  destIata: string;
  etd: string;
  eta: string;
  cctCeMercante: boolean;
  possuiDta: boolean;
  possuiEntregaRodo: boolean;
  possuiSeguro: boolean;
  statusOperacional: string;
  responsible: string;
  nextAction: string;
  observations: string;
  vesselVoyage?: string;
  incoterm?: string;
}

interface CctCeMercanteDetail {
  processId: string;
  ceMercanteNumero: string;
  lastUpdated: string;
  status: "PENDENTE" | "TRANSMITIDO" | "MANIFESTADO" | "NÃO APLICÁVEL";
  navio?: string;
}

interface DtaRodoDetail {
  processId: string;
  extratoDesovaFotos: string;
  envioDocRegistroDta: boolean;
  extratoDta: boolean;
  inicioTransito: string;
  conclusaoTransito: string;
  tipo: "DTA" | "RODOVIARIO" | "DTA + RODOVIARIO" | "N/A";
  observacoes?: string;
}

interface InvoiceAgDetail {
  processId: string;
  invoiceNumero: string;
  emissao: string;
  vencimento: string;
  moeda: "USD" | "EUR" | "BRL";
  valor: number;
  observacoes?: string;
}

interface SeguroDetail {
  processId: string;
  solicitacaoAverbacao: string;
  averbacaoRecebida: boolean;
  observacoes?: string;
}

interface DocumentoProcesso {
  id: string;
  processId: string;
  tipoDocumento: string;
  nomeArquivo: string;
  linkArquivo: string;
  uploadedAt: string;
  uploadedBy: string;
  tamanho: string;
}

interface HistoricoEvento {
  id: string;
  processId: string;
  dataHora: string;
  usuario: string;
  campoAlterado: string;
  valorAntigo: string;
  valorNovo: string;
  descricao: string;
}

interface SpreadsheetState {
  processes: ImpProcess[];
  cctDetails: Record<string, CctCeMercanteDetail>;
  dtaDetails: Record<string, DtaRodoDetail>;
  invoiceDetails: Record<string, InvoiceAgDetail>;
  seguroDetails: Record<string, SeguroDetail>;
  documents: DocumentoProcesso[];
  history: HistoricoEvento[];
}

const PORT = 3000;
const DB_PATH = path.join(process.cwd(), "db.json");
const UPLOADS_DIR = path.join(process.cwd(), "uploads");

// Ensure uploads folder exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// 1 User Account bootstrapped by default
const BOOTSTRAP_USERS: User[] = [
  { id: "USR-001", name: "Flávio Dutra", email: "dutraj@gmail.com", role: "ADMIN", active: true, password: "admin" }
];

// Read/Write files securely with fallback check
function loadDb(): { users: User[]; state: SpreadsheetState } {
  if (!fs.existsSync(DB_PATH)) {
    // Return standard fallback
    const fallbackState: SpreadsheetState = {
      processes: [
        {
          id: "IMP-2026-0001",
          proposalId: "PROP-8420",
          client: "Inovação Tecnológica Ltda",
          shipper: "Shenzhen Global Components Co.",
          agent: "Asia Shipping Group",
          carrier: "Maersk Brazil",
          modal: "SEA",
          shippingInstructionsDate: "12/05",
          coletaCarga: true,
          draftStatus: "Aprovado",
          bookingReference: "BK-SHG-98412",
          mawbMbl: "MSK948123019",
          hawbHbl: "HB9402948",
          containerNumber: "MSKU849201-4",
          originIata: "SZX",
          destIata: "SSZ",
          etd: "15/05",
          eta: "04/06",
          cctCeMercante: false,
          possuiDta: true,
          possuiEntregaRodo: true,
          possuiSeguro: true,
          statusOperacional: "EMBARCADO",
          responsible: "Flávio Dutra",
          nextAction: "Monitorar chegada do navio e conferir CCT",
          observations: "Placas Eletrônicas e Microcontroladores",
          vesselVoyage: "MAERSK Ipanema / V.2405",
          incoterm: "FOB"
        },
        {
          id: "IMP-2026-0002",
          proposalId: "PROP-3942",
          client: "Alimentos do Brasil S.A.",
          shipper: "Haddad Food Products Corp",
          agent: "Kuehne + Nagel Limitada",
          carrier: "MSC Shipping",
          modal: "SEA",
          shippingInstructionsDate: "20/05",
          coletaCarga: true,
          draftStatus: "Enviado",
          bookingReference: "MSC-GEN-2049",
          mawbMbl: "MSCUA109842",
          hawbHbl: "HBLGEN1029",
          containerNumber: "TGHU492018-0",
          originIata: "GEN",
          destIata: "RIO",
          etd: "22/05",
          eta: "06/06",
          cctCeMercante: true,
          possuiDta: false,
          possuiEntregaRodo: true,
          possuiSeguro: false,
          statusOperacional: "DESTINO",
          responsible: "Flávio Dutra",
          nextAction: "Liberar no terminal e agendar entrega",
          observations: "Azeite de Oliva e Conservas",
          vesselVoyage: "MSC Geneva / V.84",
          incoterm: "FOB"
        },
        {
          id: "IMP-2026-0003",
          proposalId: "PROP-1084",
          client: "Metalúrgica Força Sul",
          shipper: "Essen GMBH Machinery",
          agent: "DHL Global Forwarding",
          carrier: "Hapag-Lloyd AG",
          modal: "SEA",
          shippingInstructionsDate: "05/05",
          coletaCarga: true,
          draftStatus: "Aprovado",
          bookingReference: "HL-HAM-11228",
          mawbMbl: "HAPG8491029",
          hawbHbl: "HBLHAM5011",
          containerNumber: "HLXU771029-3",
          originIata: "HAM",
          destIata: "SSZ",
          etd: "10/05",
          eta: "15/06",
          cctCeMercante: false,
          possuiDta: true,
          possuiEntregaRodo: true,
          possuiSeguro: true,
          statusOperacional: "AGUARDANDO SI",
          responsible: "Juliana Santos",
          nextAction: "Cobrar preenchimento das instruções do agente",
          observations: "Moldes Metálicos de Precisão Industrial",
          vesselVoyage: "HAPAG Hamburg / V.12E",
          incoterm: "CIF"
        }
      ],
      cctDetails: {
        "IMP-2026-0002": {
          processId: "IMP-2026-0002",
          ceMercanteNumero: "0823091238910",
          lastUpdated: "2026-05-30",
          status: "TRANSMITIDO",
          navio: "MSC Geneva"
        }
      },
      dtaDetails: {
        "IMP-2026-0001": {
          processId: "IMP-2026-0001",
          extratoDesovaFotos: "Recebido",
          envioDocRegistroDta: true,
          extratoDta: false,
          inicioTransito: "22/05",
          conclusaoTransito: "25/05",
          tipo: "DTA + RODOVIARIO"
        },
        "IMP-2026-0003": {
          processId: "IMP-2026-0003",
          extratoDesovaFotos: "Pendente",
          envioDocRegistroDta: false,
          extratoDta: false,
          inicioTransito: "",
          conclusaoTransito: "",
          tipo: "DTA"
        }
      },
      invoiceDetails: {
        "IMP-2026-0001": {
          processId: "IMP-2026-0001",
          invoiceNumero: "INV-2026-881",
          emissao: "14/05",
          vencimento: "14/06",
          valor: 2450.00,
          moeda: "USD"
        },
        "IMP-2026-0002": {
          processId: "IMP-2026-0002",
          invoiceNumero: "INV-MSC-110",
          emissao: "21/05",
          vencimento: "21/06",
          valor: 1850.00,
          moeda: "EUR"
        }
      },
      seguroDetails: {
        "IMP-2026-0001": {
          processId: "IMP-2026-0001",
          solicitacaoAverbacao: "14/05",
          averbacaoRecebida: true
        }
      },
      documents: [
         {
           id: "DOC-001",
           processId: "IMP-2026-0001",
           tipoDocumento: "Draft MBL",
           nomeArquivo: "draft-mbl-msk-98412.pdf",
           linkArquivo: "#",
           uploadedAt: "14/05/2026",
           uploadedBy: "Flávio Dutra",
           tamanho: "348 KB"
         }
      ],
      history: [
         {
           id: "HIS-001",
           processId: "IMP-2026-0001",
           dataHora: "01/06/2026 13:20",
           usuario: "Flávio Dutra",
           campoAlterado: "Status Operacional",
           valorAntigo: "BOOKING",
           valorNovo: "EMBARCADO",
           descricao: "Embarque de preenchimento inicial pelo servidor."
         }
      ]
    };
    saveDb(BOOTSTRAP_USERS, fallbackState);
    return { users: BOOTSTRAP_USERS, state: fallbackState };
  }

  try {
    let raw = fs.readFileSync(DB_PATH, "utf-8");
    // Dynamic on-the-fly migration of admin name from Flávio Despachante to Flávio Dutra
    raw = raw.replace(/Fl\\u00e1vio Despachante/g, "Fl\\u00e1vio Dutra");
    raw = raw.replace(/Fl\u00e1vio Despachante/g, "Fl\u00e1vio Dutra");
    raw = raw.replace(/Flávio Despachante/g, "Flávio Dutra");
    const parsed = JSON.parse(raw);
    let loadedUsers = parsed.users || BOOTSTRAP_USERS;

    // Filter out juliana to fulfill user request to leave only dutraj@gmail.com
    loadedUsers = loadedUsers.filter((u: User) =>
      u.email.toLowerCase() !== "juliana@csklogistica.com" &&
      u.email.toLowerCase() !== "juliana@vanguard.com"
    );

    // Ensure dutraj@gmail.com is present in load
    if (!loadedUsers.some((u: User) => u.email.toLowerCase() === "dutraj@gmail.com")) {
      loadedUsers.push({ id: "USR-001", name: "Flávio Dutra", email: "dutraj@gmail.com", role: "ADMIN", active: true, password: "admin" });
    }

    const finalState = parsed.state || { processes: [], cctDetails: {}, dtaDetails: {}, invoiceDetails: {}, seguroDetails: {}, documents: [], history: [] };
    // Immediately save migrated names back to disk so db.json is persistently updated
    saveDb(loadedUsers, finalState);

    return {
      users: loadedUsers,
      state: finalState
    };
  } catch (err) {
    console.error("Error reading database file, using fallback:", err);
    // Return sanitized bootstrap list
    return { users: BOOTSTRAP_USERS, state: { processes: [], cctDetails: {}, dtaDetails: {}, invoiceDetails: {}, seguroDetails: {}, documents: [], history: [] } };
  }
}

function saveDb(users: User[], state: SpreadsheetState) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify({ users, state }, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing to database:", err);
  }
}

async function startServer() {
  const app = express();

  // Allow larger JSON strings (for document base64 payloads)
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Static route for serving documents uploaded to the system
  app.use("/uploads", express.static(UPLOADS_DIR));

  // --- API DEFINITIONS ---

  // Auth: Login
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    const { users } = loadDb();
    const user = users.find(u => u.email.toLowerCase() === String(email).toLowerCase() && u.password === password);
    if (!user) {
      return res.status(401).json({ error: "E-mail ou senha incorretos." });
    }
    if (!user.active) {
      return res.status(403).json({ error: "Este usuário foi desativado pelo administrador." });
    }
    // Return safe object without exposing password explicitly
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.active
      }
    });
  });

  // Auth: Sign Up / Register User
  app.post("/api/auth/register", (req, res) => {
    const { name, email, password, role } = req.body;
    const { users, state } = loadDb();

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Preencha todos os campos obrigatórios." });
    }

    if (users.some(u => u.email.toLowerCase() === String(email).toLowerCase())) {
      return res.status(400).json({ error: "Já existe um usuário cadastrado com este e-mail." });
    }

    const newUser: User = {
      id: "USR-" + Math.floor(1000 + Math.random() * 9000),
      name,
      email,
      role: role || "OPERADOR",
      active: true,
      password
    };

    users.push(newUser);
    saveDb(users, state);

    res.json({
      success: true,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        active: newUser.active
      }
    });
  });

  // Fetch Users
  app.get("/api/auth/users", (req, res) => {
    const { users } = loadDb();
    const safeUsers = users.map(({ id, name, email, role, active }) => ({ id, name, email, role, active }));
    res.json({ users: safeUsers });
  });

  // Update specific User status or role (Admin config)
  app.post("/api/auth/users/update", (req, res) => {
    const { id, role, active, password, name } = req.body;
    const { users, state } = loadDb();
    const idx = users.findIndex(u => u.id === id);

    if (idx === -1) {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }

    if (role !== undefined) users[idx].role = role;
    if (active !== undefined) users[idx].active = active;
    if (name !== undefined) users[idx].name = name;
    if (password) users[idx].password = password;

    saveDb(users, state);
    res.json({ success: true, user: users[idx] });
  });

  // Fetch Full Spreadsheet State
  app.get("/api/state", (req, res) => {
    const { state } = loadDb();
    res.json(state);
  });

  // Save State and execute Autonomic rules
  app.post("/api/state", (req, res) => {
    const incomingData = req.body; // Expects complete SpreadsheetState
    const { users, state: oldState } = loadDb();
    const currentUserEmail = req.headers["x-user-email"] ? String(req.headers["x-user-email"]) : "Sistema";
    const currentUserName = req.headers["x-user-name"] ? String(req.headers["x-user-name"]) : "Sistema Sincronizado";

    const updatedState: SpreadsheetState = {
      processes: incomingData.processes || [],
      cctDetails: incomingData.cctDetails || {},
      dtaDetails: incomingData.dtaDetails || {},
      invoiceDetails: incomingData.invoiceDetails || {},
      seguroDetails: incomingData.seguroDetails || {},
      documents: incomingData.documents || [],
      history: incomingData.history || []
    };

    // Auto-create lists for tracking differences & logging history
    const historyLogs: HistoricoEvento[] = [...updatedState.history];

    // Check newly added processes in updated state vs. previous state
    updatedState.processes.forEach((proc) => {
      let oldProc = oldState.processes.find(p => p.id === proc.id);

      // --- RENAME RULE: If oldProc by ID not found, check if there is a match by proposalId (which is unique & unchanged) ---
      if (!oldProc && proc.proposalId) {
        const renamedFromProc = oldState.processes.find(p => p.proposalId === proc.proposalId);
        if (renamedFromProc) {
          const oldId = renamedFromProc.id;
          const newId = proc.id;
          console.log(`Server detected process ID rename from ${oldId} to ${newId}`);

          // Update process ID in oldState to align with comparison logic
          renamedFromProc.id = newId;
          oldProc = renamedFromProc;

          // Align related details in oldState so comparison doesn't think they are deleted and recreated
          if (oldState.cctDetails[oldId]) {
            oldState.cctDetails[newId] = { ...oldState.cctDetails[oldId], processId: newId };
            delete oldState.cctDetails[oldId];
          }
          if (oldState.dtaDetails[oldId]) {
            oldState.dtaDetails[newId] = { ...oldState.dtaDetails[oldId], processId: newId };
            delete oldState.dtaDetails[oldId];
          }
          if (oldState.invoiceDetails[oldId]) {
            oldState.invoiceDetails[newId] = { ...oldState.invoiceDetails[oldId], processId: newId };
            delete oldState.invoiceDetails[oldId];
          }
          if (oldState.seguroDetails[oldId]) {
            oldState.seguroDetails[newId] = { ...oldState.seguroDetails[oldId], processId: newId };
            delete oldState.seguroDetails[oldId];
          }

          // Align documents in incoming updatedState
          updatedState.documents = updatedState.documents.map((doc) =>
            doc.processId === oldId ? { ...doc, processId: newId } : doc
          );

          // Align history logs in incoming updatedState
          updatedState.history = updatedState.history.map((h) =>
            h.processId === oldId ? { ...h, processId: newId } : h
          );

          // Add a history record for the rename action
          historyLogs.push({
            id: "HIS-" + Math.floor(100000 + Math.random() * 900000),
            processId: newId,
            dataHora: new Date().toLocaleString("pt-BR"),
            usuario: currentUserName,
            campoAlterado: "ID PROCESSO",
            valorAntigo: oldId,
            valorNovo: newId,
            descricao: `Alterou o número do Processo ID de "${oldId}" para "${newId}".`
          });
        }
      }

      // --- RULE 1: Autonomic creations for completely NEW processes ---
      if (!oldProc) {
        // Logging details in history
        historyLogs.push({
          id: "HIS-" + Math.floor(100000 + Math.random() * 900000),
          processId: proc.id,
          dataHora: new Date().toLocaleString("pt-BR"),
          usuario: currentUserName,
          campoAlterado: "PROCESSO",
          valorAntigo: "",
          valorNovo: proc.id,
          descricao: `Processo criado via nuvem pelo usuário.`
        });

        // "Ao criar um novo processo, criar automaticamente registros vinculados em CCT CE Mercante e Invoice AG."
        if (!updatedState.cctDetails[proc.id]) {
          updatedState.cctDetails[proc.id] = {
            processId: proc.id,
            ceMercanteNumero: "",
            lastUpdated: new Date().toISOString().split("T")[0],
            status: "PENDENTE",
            navio: proc.vesselVoyage || ""
          };
        }

        if (!updatedState.invoiceDetails[proc.id]) {
          updatedState.invoiceDetails[proc.id] = {
            processId: proc.id,
            invoiceNumero: "INV-" + Math.floor(1000 + Math.random() * 9000),
            emissao: new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
            vencimento: "",
            moeda: "USD",
            valor: 0
          };
        }

        // "Se 'Possui DTA' for marcado como SIM (true), criar registro em DTA Rodoviário."
        // "Se 'Possui Entrega Rodoviária' for marcado como SIM (true), criar registro em DTA Rodoviário com tipo Rodoviário."
        // "Se 'Possui DTA' e 'Possui Entrega Rodoviária' forem SIM (true), criar registro com tipo DTA + Rodoviário."
        if (proc.possuiDta || proc.possuiEntregaRodo) {
          let tipo: "DTA" | "RODOVIARIO" | "DTA + RODOVIARIO" | "N/A" = "N/A";
          if (proc.possuiDta && proc.possuiEntregaRodo) tipo = "DTA + RODOVIARIO";
          else if (proc.possuiDta) tipo = "DTA";
          else if (proc.possuiEntregaRodo) tipo = "RODOVIARIO";

          if (!updatedState.dtaDetails[proc.id]) {
            updatedState.dtaDetails[proc.id] = {
              processId: proc.id,
              extratoDesovaFotos: "Pendente",
              envioDocRegistroDta: false,
              extratoDta: false,
              inicioTransito: "",
              conclusaoTransito: "",
              tipo
            };
          }
        }

        // "Se 'Possui Seguro' for marcado como SIM (true), criar registro em Seguro."
        if (proc.possuiSeguro && !updatedState.seguroDetails[proc.id]) {
          updatedState.seguroDetails[proc.id] = {
            processId: proc.id,
            solicitacaoAverbacao: "",
            averbacaoRecebida: false
          };
        }
      } else {
        // --- RULE 2: Compute and log edits dynamically in existing processes ---
        const fieldsToTrack: (keyof ImpProcess)[] = [
          "modal", "client", "shipper", "agent", "carrier", "shippingInstructionsDate",
          "coletaCarga", "draftStatus", "bookingReference", "mawbMbl", "hawbHbl",
          "containerNumber", "originIata", "destIata", "etd", "eta", "cctCeMercante",
          "possuiDta", "possuiEntregaRodo", "possuiSeguro", "statusOperacional",
          "responsible", "nextAction", "observations"
        ];

        fieldsToTrack.forEach(field => {
          if (String(proc[field]) !== String(oldProc[field])) {
            historyLogs.push({
              id: "HIS-" + Math.floor(100000 + Math.random() * 900000),
              processId: proc.id,
              dataHora: new Date().toLocaleString("pt-BR"),
              usuario: currentUserName,
              campoAlterado: String(field),
              valorAntigo: String(oldProc[field] !== undefined ? oldProc[field] : ""),
              valorNovo: String(proc[field] !== undefined ? proc[field] : ""),
              descricao: `Alterou ${field} de "${oldProc[field]}" para "${proc[field]}".`
            });
          }
        });

        // Sincronizações secundárias de triggers dinâmicos de bandeiras modificadas
        // Se mudou DTA/Rodoviario, sincroniza o Tipo na aba DTA Rodoviário
        if (proc.possuiDta !== oldProc.possuiDta || proc.possuiEntregaRodo !== oldProc.possuiEntregaRodo) {
          let tipo: "DTA" | "RODOVIARIO" | "DTA + RODOVIARIO" | "N/A" = "N/A";
          if (proc.possuiDta && proc.possuiEntregaRodo) tipo = "DTA + RODOVIARIO";
          else if (proc.possuiDta) tipo = "DTA";
          else if (proc.possuiEntregaRodo) tipo = "RODOVIARIO";

          if (tipo !== "N/A") {
            if (!updatedState.dtaDetails[proc.id]) {
              updatedState.dtaDetails[proc.id] = {
                processId: proc.id,
                extratoDesovaFotos: "Pendente",
                envioDocRegistroDta: false,
                extratoDta: false,
                inicioTransito: "",
                conclusaoTransito: "",
                tipo
              };
            } else if (updatedState.dtaDetails[proc.id].tipo !== tipo) {
              updatedState.dtaDetails[proc.id].tipo = tipo;
            }
          }
        }

        // Se marcou Seguro como true, cria linha no Seguro se não tiver
        if (proc.possuiSeguro && !oldProc.possuiSeguro) {
          if (!updatedState.seguroDetails[proc.id]) {
            updatedState.seguroDetails[proc.id] = {
              processId: proc.id,
              solicitacaoAverbacao: "",
              averbacaoRecebida: false
            };
          }
        }
      }
    });

    // Save final updated array
    updatedState.history = historyLogs;
    saveDb(users, updatedState);
    res.json(updatedState);
  });

  // Upload document attachment
  app.post("/api/upload", (req, res) => {
    const { processId, tipoDocumento, nomeArquivo, fileBase64, uploadedBy } = req.body;

    if (!processId || !tipoDocumento || !nomeArquivo || !fileBase64) {
      return res.status(400).json({ error: "Parâmetros de upload inválidos" });
    }

    try {
      // Decode base64 and save to disk
      const buffer = Buffer.from(fileBase64.split(",").pop() || fileBase64, "base64");
      const safeName = Date.now() + "_" + nomeArquivo.replace(/[^a-zA-Z0-9.-]/g, "_");
      const fileSavePath = path.join(UPLOADS_DIR, safeName);

      fs.writeFileSync(fileSavePath, buffer);

      // Save record to DB
      const { users, state } = loadDb();
      const newDoc: DocumentoProcesso = {
        id: "DOC-" + Math.floor(10000 + Math.random() * 90000),
        processId,
        tipoDocumento,
        nomeArquivo: nomeArquivo,
        linkArquivo: `/uploads/${safeName}`,
        uploadedAt: new Date().toLocaleDateString("pt-BR"),
        uploadedBy: uploadedBy || "Usuário",
        tamanho: (buffer.length / 1024 < 1024) 
          ? Math.round(buffer.length / 1024) + " KB" 
          : (buffer.length / (1024 * 1024)).toFixed(1) + " MB"
      };

      state.documents.push(newDoc);

      // Log in history
      state.history.push({
        id: "HIS-" + Math.floor(100000 + Math.random() * 900000),
        processId,
        dataHora: new Date().toLocaleString("pt-BR"),
        usuario: uploadedBy || "Usuário",
        campoAlterado: "Documento Anexo",
        valorAntigo: "",
        valorNovo: nomeArquivo,
        descricao: `Anexou o documento "${tipoDocumento}" (${newDoc.tamanho}).`
      });

      saveDb(users, state);
      res.json({ success: true, document: newDoc, state });
    } catch (err) {
      console.error("Upload error:", err);
      res.status(500).json({ error: "Erro ao salvar anexo no servidor de nuvem." });
    }
  });

  // Delete attached document
  app.post("/api/documents/delete", (req, res) => {
    const { id, processId, usuario } = req.body;
    const { users, state } = loadDb();

    const idx = state.documents.findIndex(d => d.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: "Documento não encontrado." });
    }

    const docToDelete = state.documents[idx];
    state.documents.splice(idx, 1);

    // Try deleting from fs
    try {
      const fileName = path.basename(docToDelete.linkArquivo);
      const fsPath = path.join(UPLOADS_DIR, fileName);
      if (fs.existsSync(fsPath)) {
        fs.unlinkSync(fsPath);
      }
    } catch (err) {
      console.error("Failed to delete physical file", err);
    }

    // Add change log
    state.history.push({
      id: "HIS-" + Math.floor(100000 + Math.random() * 900000),
      processId: processId || docToDelete.processId,
      dataHora: new Date().toLocaleString("pt-BR"),
      usuario: usuario || "Usuário",
      campoAlterado: "Exclusão Documento Anexo",
      valorAntigo: docToDelete.nomeArquivo,
      valorNovo: "",
      descricao: `Removeu o documento anexo "${docToDelete.nomeArquivo}".`
    });

    saveDb(users, state);
    res.json({ success: true, state });
  });

  // --- VITE DEV AND PROD MIDDLEWARE SETUP ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    // Serve static frontend bundle
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // PORT Binding for Nginx client mapping inside sandboxed containment
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Cloud Import Follow-up SaaS running on http://localhost:${PORT}`);
  });
}

startServer();
