import React, { useState, useEffect } from "react";
import { User } from "../types";
import { Users, Shield, ShieldCheck, Mail, ToggleLeft, ToggleRight, UserPlus, Key, Eye, EyeOff, Check, AlertCircle } from "lucide-react";

interface UserAccountsConfigProps {
  currentUser: User;
  onUpdateCurrentUser: (user: User) => void;
}

export default function UserAccountsConfig({
  currentUser,
  onUpdateCurrentUser
}: UserAccountsConfigProps) {
  const [usersList, setUsersList] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Edit own profile Form
  const [newName, setNewName] = useState(currentUser.name);
  const [newPassword, setNewPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [msg, setMsg] = useState("");
  const [msgType, setMsgType] = useState<"ok" | "err">("ok");

  const [isAdmin, setIsAdmin] = useState(currentUser.role === "ADMIN");

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/users");
      const data = await res.json();
      if (res.ok) {
        setUsersList(data.users);
      }
    } catch (err) {
      console.error("Error loaded users:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    setIsAdmin(currentUser.role === "ADMIN");
  }, [currentUser]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");

    try {
      const payload: any = { id: currentUser.id, name: newName };
      if (newPassword) payload.password = newPassword;

      const res = await fetch("/api/auth/users/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao atualizar cadastro");
      }

      setMsg("Perfil de operador atualizado com sucesso!");
      setMsgType("ok");
      setNewPassword("");

      // Propagate current user session info back
      onUpdateCurrentUser({
        ...currentUser,
        name: newName
      });
    } catch (err: any) {
      setMsg(err.message || "Falha técnica no servidor de nuvem.");
      setMsgType("err");
    }
  };

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    if (id === currentUser.id) {
      alert("Não é possível desativar sua própria sessão administrativa ativa.");
      return;
    }

    try {
      const res = await fetch("/api/auth/users/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, active: !currentStatus })
      });

      if (res.ok) {
        fetchUsers();
      }
    } catch (err) {
      console.error("Failed to toggle operator state");
    }
  };

  const handleRoleChange = async (id: string, newRole: "ADMIN" | "OPERADOR" | "CLIENTE") => {
    if (id === currentUser.id) {
      alert("Você não pode revogar seus próprios privilégios de Administrador.");
      return;
    }

    try {
      const res = await fetch("/api/auth/users/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, role: newRole })
      });

      if (res.ok) {
        fetchUsers();
      }
    } catch (err) {
      console.error("Failed to update user role");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 font-sans">
      
      {/* Profile edit settings */}
      <div className="lg:col-span-5 bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md shadow-xl h-fit space-y-6">
        <div>
          <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Key className="h-4.5 w-4.5 text-blue-400" />
            Meus Dados Operacionais
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">
            Mantenha seu nome e credenciais de login protegidas.
          </p>
        </div>

        {msg && (
          <div className={`p-3.5 rounded-xl text-xs flex items-center gap-2 ${
            msgType === "ok" ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "bg-red-500/10 border border-red-500/20 text-red-400"
          }`}>
            {msgType === "ok" ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            <span>{msg}</span>
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Identificador único</label>
            <input
              type="text"
              disabled
              value={currentUser.id}
              className="w-full bg-slate-950/80 border border-white/5 rounded-xl py-2 px-3 text-xs text-slate-500 font-mono focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Nível de Acesso</label>
            <div className="flex items-center gap-2 text-xs font-bold text-blue-400 font-mono bg-blue-500/10 p-2.5 rounded-xl border border-blue-500/20">
              <ShieldCheck className="h-4 w-4" />
              <span>{currentUser.role} PRIVILEGED</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">E-mail Corporativo</label>
            <input
              type="text"
              disabled
              value={currentUser.email}
              className="w-full bg-slate-950/80 border border-white/5 rounded-xl py-2 px-3 text-xs text-slate-500 font-mono focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Nome de Exibição</label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full bg-slate-950 border border-white/10 rounded-xl py-2.5 px-3 text-xs text-white focus:ring-2 focus:ring-blue-500 focus:outline-none font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Nova Senha</label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Deixe em branco para manter atual"
                className="w-full bg-slate-950 border border-white/10 rounded-xl py-2.5 pl-3 pr-10 text-xs text-white focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-3 text-slate-500 hover:text-white"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition duration-200 cursor-pointer shadow-lg"
          >
            Atualizar Perfil Operacional
          </button>

        </form>
      </div>

      {/* Cloud operators table (Accessible/editable only by admin user types) */}
      <div className="lg:col-span-7 bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md shadow-xl flex flex-col justify-between">
        <div className="space-y-5">
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Users className="h-4.5 w-4.5 text-blue-400" />
              Time de Operadores Autorizados
            </h3>
            <p className="text-[11px] text-slate-400 mt-1">
              {isAdmin 
                ? "Como ADMINISTRADOR, você pode delegar permissões e suspender operadores temporários." 
                : "Abaixo estão os despachantes responsáveis conectados globalmente no banco de dados."}
            </p>
          </div>

          {loading ? (
            <div className="text-center py-12 text-xs font-mono text-slate-500">Consultando nuvem de usuários...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 font-mono">
                    <th className="py-2.5 font-semibold">Nome</th>
                    <th className="py-2.5 font-semibold">Credencial (E-mail)</th>
                    <th className="py-2.5 font-semibold">Nível de Permissão</th>
                    <th className="py-2.5 text-center font-semibold">Status Acesso</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-200">
                  {usersList.map((user) => (
                    <tr key={user.id} className="hover:bg-white/5 transition">
                      <td className="py-3 font-semibold text-white">{user.name}</td>
                      <td className="py-3 font-mono text-slate-400 text-xxs">{user.email}</td>
                      <td className="py-3">
                        {isAdmin ? (
                          <select
                            value={user.role}
                            disabled={user.id === currentUser.id}
                            onChange={(e) => handleRoleChange(user.id, e.target.value as any)}
                            className="bg-slate-950 border border-white/10 rounded-lg py-1 px-2 text-[11px] text-slate-300 font-bold focus:outline-none"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="OPERADOR">OPERADOR</option>
                            <option value="CLIENTE">CLIENTE (View Only)</option>
                          </select>
                        ) : (
                          <span className="text-[10px] font-mono font-bold text-blue-400">{user.role}</span>
                        )}
                      </td>
                      <td className="py-3 text-center">
                        <button
                          disabled={!isAdmin || user.id === currentUser.id}
                          onClick={() => handleToggleActive(user.id, user.active)}
                          className={`p-1 rounded transition ${
                            !isAdmin 
                              ? "opacity-50 cursor-not-allowed" 
                              : "hover:bg-slate-950/50 cursor-pointer"
                          }`}
                        >
                          {user.active ? (
                            <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1 justify-center">
                              Ativo
                            </span>
                          ) : (
                            <span className="text-[10px] bg-red-500/10 border border-red-500/25 text-red-400 font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1 justify-center animate-pulse">
                              Suspenso
                            </span>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="pt-6 border-t border-white/5 mt-6 text-[10px] text-slate-500 font-mono">
          CSK Logística Multi-client Tenant Encryption. Todas as alterações são monitoradas para auditoria.
        </div>

      </div>

    </div>
  );
}
