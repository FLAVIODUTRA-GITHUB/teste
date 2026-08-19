import React, { useState } from "react";
import { User } from "../types";
import { Briefcase, Lock, Mail, Users, ArrowRight, Check, AlertCircle } from "lucide-react";

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState<"OPERADOR" | "CLIENTE">("OPERADOR");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Preencha todos os campos.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao efetuar login");
      }

      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError("Preencha todos os campos obrigatórios.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao cadastrar usuário");
      }

      setSuccess("Operador cadastrado com sucesso! Use suas credenciais para entrar.");
      setIsRegistering(false);
      setPassword("");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b19] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      
      {/* Background Decorative Blobs */}
      <div className="absolute top-[-100px] left-[-100px] w-96 h-96 bg-blue-500/10 blur-[120px] pointer-events-none z-0"></div>
      <div className="absolute bottom-[-100px] right-[-100px] w-96 h-96 bg-indigo-500/10 blur-[120px] pointer-events-none z-0"></div>

      <div className="max-w-md w-full relative z-10">
        
        {/* Logo/Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="bg-gradient-to-tr from-blue-600 to-blue-500 p-4 rounded-2xl shadow-[0_0_30px_rgba(59,130,246,0.3)] mb-4 animate-bounce">
            <Briefcase className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">CSK Logística</h1>
          <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest font-bold">CSK LOGISTICA FOLLOW UP SaaS</p>
        </div>

        {/* Auth Glass Card */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-xl shadow-2xl space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">
              {isRegistering ? "Cadastro de Novo Operador" : "Acesso ao Sistema"}
            </h2>
            <p className="text-xs text-slate-400">
              {isRegistering 
                ? "Registre um novo despachante para gerenciar os processos." 
                : "Entre com suas credenciais autorizadas para monitorar as cargas."}
            </p>
          </div>

          {error && (
            <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2.5 text-xs text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2.5 text-xs text-emerald-400">
              <Check className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-4">
            
            {isRegistering && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">Nome Completo</label>
                <div className="relative">
                  <Users className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="ex: Flávio Dutra"
                    className="w-full bg-slate-950/40 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-slate-600 font-medium"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">E-mail Corporativo</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ex: dutraj@gmail.com"
                  className="w-full bg-slate-950/40 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-slate-600 font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between">
                <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">Senha</label>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950/40 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-slate-600 font-mono"
                />
              </div>
            </div>

            {isRegistering && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">Cargo no Sistema</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full bg-slate-950 border border-white/10 rounded-xl py-3 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="OPERADOR" className="bg-slate-900">Despachante Operacional (OPERADOR)</option>
                  <option value="CLIENTE" className="bg-slate-900">Visualizador de Carga (CLIENTE)</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-bold py-3 px-4 rounded-xl transition duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(59,130,246,0.2)] mt-6 hover:scale-[1.01]"
            >
              {loading ? (
                <span>Aguarde pioneiro...</span>
              ) : (
                <>
                  <span>{isRegistering ? "Criar Conta Operador" : "Entrar no Sistema"}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Toggle Screen */}
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => {
                setIsRegistering(!isRegistering);
                setError("");
                setSuccess("");
              }}
              className="text-xs text-blue-400 hover:text-blue-300 font-semibold"
            >
              {isRegistering ? "Já possui cadastro? Faça o login" : "Criar nova conta de operador"}
            </button>
          </div>

          {/* Demo Credentials Box */}
          <div className="bg-slate-950/50 border border-white/5 rounded-2xl p-4 text-[11px]">
            <span className="font-bold text-blue-400 uppercase tracking-wide block mb-1">Acesso Demonstração Rápido:</span>
            <div className="space-y-1 text-slate-400 font-mono">
              <div>Administrador & Operador: <span className="text-white font-bold">dutraj@gmail.com</span> / <span className="text-white">admin</span></div>
            </div>
          </div>

        </div>

        {/* Corporate Rights Footer */}
        <p className="text-center text-[10px] text-slate-600 font-mono mt-6">
          © 2026 CSK Logística S/A. Cloud Protected Service.
        </p>

      </div>
    </div>
  );
}
