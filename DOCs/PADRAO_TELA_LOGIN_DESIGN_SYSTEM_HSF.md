# 🏛️ Padrão Oficial de Tela de Login — Design System HSF (Hospital São Francisco)

> **Documento de Engenharia & Design de Software**  
> **Autor:** Carlos Luiz Amaral (TI HSF)  
> **Versão:** 2.0 (Produção / Enterprise Standard)  
> **Status:** Padrão Oficial Homologado para Novos Projetos (ServiceDesk, PEP Transplante Renal, Portais e Sistemas Internos)

---

## 1. Visão Geral e Propósito

Esta documentação padroniza a arquitetura, o design visual e o fluxo de autenticação da **Tela de Login Institucional** desenvolvida para os sistemas da Associação e Hospital São Francisco na Providência de Deus (HSF).

O objetivo deste padrão é garantir que qualquer novo projeto (como o **PEP Transplante Renal**, portais clínicos ou sistemas de apoio) mantenha:
1. **Identidade Visual Unificada:** Reconhecimento imediato da marca corporativa hospitalar.
2. **Experiência do Usuário (UX) Superior:** Layout responsivo split-screen (50/50 no desktop, formulário limpo e centrado no mobile).
3. **Autenticação Híbrida/Dual:** Suporte nativo tanto para usuários do **Tasy EMR** quanto para **Login Local** (contingência e analistas de TI).
4. **Resiliência e Persistência:** Sessão estável com blindagem contra recarregamentos de página (`F5` e `Ctrl + F5`).

---

## 2. Paleta de Cores e Tokens Visuais (Design System HSF)

A identidade visual utiliza a cartela nobre do HSF, combinando tons terrosos, bordôs acolhedores e o vermelho vibrante da marca hospitalar:

| Nome do Token | Valor Hex | Utilização Principal |
| :--- | :--- | :--- |
| **Vermelho Institucional HSF** | `#F22233` | Acentos luminosos, bordas ativas, detalhes de foco e spinners |
| **Bordeaux Escuro / Café Nobre** | `#3C1810` | Fundo principal da coluna de branding, botões primários e títulos |
| **Marrom Médio Institucional** | `#5C3931` | Meio do gradiente de fundo da coluna esquerda |
| **Marrom Suave / Terracota** | `#7B5D56` | Rótulos (labels), ícones em repouso e textos secundários |
| **Bordeaux Escuro Secundário** | `#732C2C` | Degradês de hover em botões e faixas decorativas |
| **Fundo Papel Principal** | `#F2EAE2` | Background da página e fundo das abas |
| **Fundo Papel Suave (Luz)** | `#FAF6F0` | Iluminação central da área de formulário |
| **Fundo Papel Amendoado** | `#EADBCE` | Transição do degradê do formulário |
| **Creme Suave de Entrada** | `#FFF8E8` | Fundo de inputs, cards explicativos e textos claros no escuro |
| **Borda Neutra Suave** | `#D9C3B0` | Bordas de cards, inputs e separadores |
| **Dourado/Bronze Accent** | `#A68C6D` | Orbes de profundidade e detalhes sutis de brilho |

---

## 3. Tipografia Oficial

- **Títulos, Números e Destaques:** `Outfit` (Google Fonts) — Proporciona elegância moderna, formas geométricas refinadas e alta legibilidade.
- **Formulários, Textos e Rótulos:** `Inter` ou fontes do sistema — Clareza máxima para entrada de dados clínicos e administrativos.

### Inclusão no `index.html` do Projeto
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
```

---

## 4. Anatomia do Layout

O layout é dividido em duas metades perfeitamente balanceadas:

```
+--------------------------------------------------------+------------------------------------------+
|                 COLUNA ESQUERDA (50%)                  |           COLUNA DIREITA (50%)           |
|                (Branding & Propósito)                  |         (Formulário & Interação)         |
|                                                        |                                          |
|  [Logo do Sistema à Esquerda + Nome + Linha de Brilho] |       [Borda Tricolor Superior]          |
|  "Pioneirismo & Excelência no Cuidado Renal..."        |   [Logo Hospital São Francisco (HSF)]    |
|  (Homenagem ao Dr. Emil Sabbaga - Pioneiro da América) |   "Boas-vindas - Escolha seu método"     |
|                                                        |                                          |
|  [Composição Fotográfica com Hover 3D em Perspectiva]  |   [ Abas: Acesso Tasy | Acesso Local ]   |
|                                                        |   [ Input Usuário / E-mail ]             |
|  [Card Glassmorphism: Sobre o Sistema Sabbaga]         |   [ Input Senha ]                        |
|                                                        |   [ Botão Primário "Entrar no Sistema" ] |
|                                                        |                                          |
|                                                        |   [ Link: Solicitar criação de conta ]   |
|                                                        |   [ Rodapé Institucional com Copyright ] |
+--------------------------------------------------------+------------------------------------------+
```

### 4.1. Coluna Esquerda: Branding Institucional (Oculta em Mobile)
- **Gradiente de Fundo:** `linear-gradient(135deg, #3C1810 0%, #5C3931 50%, #7B5D56 100%)`
- **Orbes Luminosas (Depth Orbs):** Círculos com `blur-3xl` nas cores `#F22233` e `#A68C6D` posicionados nos cantos para gerar profundidade volumétrica.
- **Padrão SVG Pontilhado:** Máscara de textura sutil com opacidade 40% em repouso.
- **Branding Header com Logo à Esquerda (Padrão Sistema Ágilis / Sistema Sabbaga):**
  - **Logo à Esquerda:** Emblema/logotipo posicionado lado a lado à esquerda do título, com moldura arredondada (`rounded-2xl`), borda `#A68C6D` e halo de luz neon via blur.
  - **Identificador Superior:** Tag institucional sutil (`UTR • HSF na Providência de Deus`) com indicador de atividade pulsante.
  - **Título Nobre:** Tipografia `Outfit` font-black com alta presença visual.
  - **Faixa de Luz Neon:** Linha horizontal em gradiente com efeito luminoso `shadow-[0_0_20px_rgba(242,34,51,0.8)]`.
- **Slogan e Homenagem:** Menção ao propósito clínico e homenagem histórica ao **Dr. Emil Sabbaga** (líder do 1º transplante renal da América Latina em 1965).
- **Card Fotográfico da Operação:** Moldura em ângulo de perspectiva (`perspective-1000`) com leve ampliação ao passar o mouse (`hover:scale-[1.03]`).
- **Box "Sobre o Sistema":** Card estilo Glassmorphism com `backdrop-blur-xl`, fundo translúcido `bg-white/5` e borda `border-white/10`.

### 4.2. Coluna Direita: Painel de Autenticação
- **Card Flutuante:** Fundo `bg-white/95`, borda suave `#D9C3B0`, cantos super-arredondados (`rounded-3xl`) e sombra profunda (`shadow-2xl`).
- **Borda Decorativa Superior:** Linha de 6px no topo com degradê tricolor: `#F22233` (Vermelho) -> `#732C2C` (Bordeaux) -> `#3C1810` (Café).
- **Brasão do Hospital HSF:** Imagem institucional centralizada com efeito de hover 3D suave.
- **Sistema de Abas (Tabs Radix/Shadcn):**
  - **Aba Tasy:** Ícone `UserCheck`, campo *"Usuário do Tasy"* + *"Senha do Tasy"*.
  - **Aba Local:** Ícone `Lock`, campo *"E-mail Cadastrado"* + *"Senha Local"* com aviso para contingência/plantão técnico.
- **Campos de Entrada (Inputs):**
  - Fundo amarelado suave `#FFF8E8` que clareia ao focar (`focus:bg-white`).
  - Ícone corporativo no lado esquerdo (`pl-11`).
  - Anel de foco com a cor institucional `#F22233` e suave halo de luz.
- **Botão Primário:**
  - Fundo inicial `#3C1810` com transição suave no hover para `bg-gradient-to-r hover:from-[#F22233] hover:to-[#732C2C]`.
  - Altura confortável para toque (48px / `h-12`).
  - Feedback tátil com clique (`active:scale-95`).

---

## 5. Modal de Carregamento Imersivo (Loading State)

Ao submeter as credenciais, um diálogo sem bordas ásperas entra em ação com:
1. **Luz Pulsante de Fundo:** Círculo com efeito de respiração (`animate-pulse`) em tom `#F22233/30`.
2. **Spinner Concêntrico:** Anel de 96px com espessura de 3px e borda rotativa no topo.
3. **Ícone de Atividade:** Pulsação sincronizada no centro do anel.
4. **Mensagem Contextual Dinâmica:**
   - *"Validando credenciais com Tasy EMR..."* (se aba Tasy)
   - *"Validando acesso no ambiente local..."* (se aba Local)
5. **Indicadores de Três Pontos (Bouncing Dots):** Indicadores rítmicos nas três cores da marca (`#F22233`, `#FFF8E8`, `#A68C6D`).

---

## 6. Dependências Necessárias no Projeto

Para reproduzir este componente em qualquer projeto Vite + React + Tailwind:

```bash
npm install lucide-react @radix-ui/react-tabs @radix-ui/react-dialog @radix-ui/react-slot class-variance-authority clsx tailwind-merge sonner
```

---

## 7. Código-Fonte Completo (Drop-in Ready)

Copie e adapte o código abaixo em seu novo projeto (ex: `src/pages/Login.tsx`):

```tsx
import React, { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Activity, Mail, User, KeyRound, Lock, UserCheck } from "lucide-react";

// ============================================================================
// 🎯 CONFIGURAÇÃO CUSTOMIZÁVEL DO NOVO PROJETO (Altere para o seu sistema)
// ============================================================================
const APP_CONFIG = {
  systemName: "Sistema Sabbaga", // Homenagem ao Dr. Emil Sabbaga (1965)
  tagline: "Pioneirismo & Excelência no Cuidado Renal",
  subtitle: "Excelência no cuidado e gestão do paciente",
  aboutTitle: "Sobre o Sistema Sabbaga",
  aboutDescription:
    "Dedicado ao Dr. Emil Sabbaga — lendário nefrologista da USP que liderou em 1965 a equipe responsável pelo primeiro transplante renal com sucesso da América Latina no HCFMUSP —, o Sistema Sabbaga digitaliza o fluxo assistencial e cirúrgico da Unidade de Transplante Renal do Hospital São Francisco na Providência de Deus, integrando pareamento de doador e receptor, transoperatório e acompanhamento laboratorial temporal contínuo.",
  logoSrc: "/logo-hsf.png", // Imagem do Hospital São Francisco na pasta public/
  sabbagaLogoSrc: "/logo-sabbaga-shield.png", // Escudo 3D com a letra S posicionado à esquerda do título
  fallbackLogoSrc: "/logo-hsf.png",
  compositionImageSrc: "/logo_inicial.avif", // Arte institucional da operação
  defaultRedirectPath: "/",
};

export const Login: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loginType, setLoginType] = useState<"tasy" | "local">("tasy");

  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from?.pathname || APP_CONFIG.defaultRedirectPath;

  // --------------------------------------------------------------------------
  // 🔐 Manipulador de Login com Tasy EMR
  // --------------------------------------------------------------------------
  const handleTasySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      // Exemplo de chamada à API de autenticação do Tasy (porta 3001 ou gateway):
      const res = await fetch("/api/tasy-auth/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email, password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Usuário ou senha incorretos no Tasy.");
      }

      // Persistência resiliente de sessão para sobreviver a F5 e Ctrl + F5:
      localStorage.setItem("sb-access-token", data.access_token);
      localStorage.setItem("sb-refresh-token", data.refresh_token);
      if (data.profile) localStorage.setItem("app_user_profile", JSON.stringify(data.profile));
      if (data.role) localStorage.setItem("app_user_role", data.role);

      toast.success("Acesso validado no Tasy com sucesso!");
      navigate(from, { replace: true });
    } catch (error: any) {
      toast.error(error.message || "Falha na comunicação com o servidor de autenticação.");
    } finally {
      setIsLoading(false);
    }
  };

  // --------------------------------------------------------------------------
  // 🔐 Manipulador de Login Local (Admin / Contingência)
  // --------------------------------------------------------------------------
  const handleLocalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      // Chame seu provedor local (Supabase, Firebase ou API interna)
      // Exemplo: await supabase.auth.signInWithPassword({ email, password });
      toast.success("Login local autenticado!");
      navigate(from, { replace: true });
    } catch (error: any) {
      toast.error(error.message || "Erro ao realizar login local.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#F2EAE2]">
      {/* ==================================================================== */}
      {/* 🏛️ COLUNA ESQUERDA: BRANDING INSTITUCIONAL (Oculta em Mobile)        */}
      {/* ==================================================================== */}
      <div 
        className="hidden lg:flex flex-col justify-center items-center p-12 text-[#FFF8E8] relative overflow-hidden" 
        style={{ background: "linear-gradient(135deg, #3C1810 0%, #5C3931 50%, #7B5D56 100%)" }}
      >
        {/* Orbes de Profundidade e Luz Atmosférica */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-[#F22233]/20 via-transparent to-transparent" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#F22233]/15 rounded-full blur-3xl opacity-80" />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#A68C6D]/20 rounded-full blur-3xl opacity-60" />

        {/* Textura Decorativa SVG Pontilhada */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI0OCwyMzIsMC4wOCkiLz48L3N2Zz4=')] opacity-40" />

        <div className="relative z-10 flex flex-col items-center text-center max-w-xl w-full">
          {/* Header do Sistema com Escudo com S à Esquerda e Tipografia Padrão Ágilis */}
          <div className="flex flex-col items-center mb-6 w-full animate-in fade-in slide-in-from-top-6 duration-700">
            {/* Bloco de Marca: Escudo com S transparente com leve sombreamento + Título Sistema Sabbaga */}
            <div className="flex items-center justify-center gap-3.5 mb-2 group">
              <div className="relative shrink-0 flex items-center justify-center">
                <img
                  src={APP_CONFIG.sabbagaLogoSrc}
                  alt="Escudo Sistema Sabbaga"
                  className="w-14 h-16 sm:w-16 sm:h-20 object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.55)] transform transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-col text-left justify-center">
                <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-black font-['Outfit'] tracking-tight text-white leading-tight drop-shadow-md">
                  <span>Sistema </span>
                  <span className="bg-gradient-to-r from-white via-white to-[#F22233] bg-clip-text text-transparent">
                    Sabbaga
                  </span>
                </h2>
                <p className="text-[10px] sm:text-[11px] font-bold text-white/95 uppercase tracking-[0.22em] mt-1 font-['Outfit'] drop-shadow-sm">
                  Gestão Clínica de Transplante Renal
                </p>
              </div>
            </div>

            {/* Linha de Luz Neon Centralizada */}
            <div className="h-0.5 w-52 bg-gradient-to-r from-transparent via-[#F22233] to-transparent rounded-full shadow-[0_0_20px_rgba(242,34,51,0.9)] mt-2" />
          </div>

          {/* Slogan de Impacto */}
          <div className="mb-6 text-center">
            <h1 className="text-2xl sm:text-3xl font-['Outfit'] font-bold leading-tight text-[#FFF8E8] drop-shadow-md">
              {APP_CONFIG.tagline}
            </h1>
            <p className="text-sm sm:text-base text-[#D9C3B0] font-normal mt-2 leading-relaxed tracking-wide max-w-lg mx-auto">
              {APP_CONFIG.subtitle}
            </p>
          </div>

          {/* Composição com Imagem Institucional Inicial sem borda com Efeito de Perspectiva 3D */}
          <div className="relative group w-full max-w-[460px] mx-auto mb-6 perspective-1000">
            <div className="absolute -inset-2 bg-gradient-to-r from-[#F22233]/30 via-[#A68C6D]/30 to-[#3C1810]/30 rounded-3xl blur-xl opacity-60 group-hover:opacity-100 group-hover:scale-105 transition-all duration-1000 pointer-events-none" />
            <div className="relative rounded-2xl overflow-hidden shadow-2xl aspect-[16/9] transform transition-transform duration-700 hover:scale-[1.03] hover:-translate-y-2">
              <img
                src={APP_CONFIG.compositionImageSrc}
                alt={APP_CONFIG.systemName}
                className="w-full h-full object-cover rounded-2xl"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#231009]/40 via-transparent to-transparent pointer-events-none rounded-2xl" />
            </div>
          </div>

          {/* Card Glassmorphism "Sobre o Sistema Sabbaga" */}
          <div className="bg-white/5 backdrop-blur-xl p-6 rounded-3xl border border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.15)] w-full transition-all hover:bg-white/10 duration-500 group text-left">
            <div className="mb-2 text-[#FFF8E8] group-hover:text-white transition-colors">
              <h3 className="text-base font-bold font-['Outfit']">
                {APP_CONFIG.aboutTitle}
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-[#FFF8E8]/80 group-hover:text-white/95 transition-colors">
              {APP_CONFIG.aboutDescription}
            </p>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 🔐 COLUNA DIREITA: FORMULÁRIO DE LOGIN E ABAS DE ACESSO             */}
      {/* ==================================================================== */}
      <div className="flex items-center justify-center p-6 md:p-12 relative overflow-hidden bg-gradient-to-br from-[#F2EAE2] via-[#FAF6F0] to-[#EADBCE] min-h-screen">
        
        <Card className="w-full max-w-[440px] shadow-2xl border border-[#D9C3B0] bg-white/95 backdrop-blur-2xl relative z-10 rounded-3xl overflow-hidden p-1">
          {/* Borda Decorativa Tricolor Superior */}
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#F22233] via-[#732C2C] to-[#3C1810]" />
          
          <CardHeader className="space-y-4 pb-0 pt-8 flex flex-col items-center">
            {/* Brasão Hospitalar HSF com Efeito Hover */}
            <div className="relative group perspective-1000 mb-2">
              <div className="absolute -inset-2 bg-gradient-to-r from-[#F22233]/20 via-[#732C2C]/20 to-[#3C1810]/20 rounded-full blur-lg opacity-0 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700 pointer-events-none" />
              
              <img 
                src={APP_CONFIG.logoSrc} 
                alt="Hospital São Francisco na Providência de Deus" 
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = APP_CONFIG.fallbackLogoSrc;
                }}
                className="h-16 object-contain relative z-10 transform transition-transform duration-500 group-hover:scale-110 group-hover:-translate-y-1 drop-shadow-sm" 
              />
            </div>
            
            <div className="space-y-1 text-center">
              <CardTitle className="text-3xl font-['Outfit'] font-black text-[#3C1810]">
                Boas-vindas
              </CardTitle>
              <CardDescription className="text-xs font-bold text-[#7B5D56] uppercase tracking-widest">
                Escolha seu método de acesso
              </CardDescription>
            </div>
          </CardHeader>

          {/* Abas de Alternância: Tasy vs Local */}
          <Tabs 
            defaultValue="tasy" 
            className="w-full px-4 mt-6"
            onValueChange={(v) => setLoginType(v as "tasy" | "local")}
          >
            <TabsList className="grid w-full grid-cols-2 rounded-xl h-11 bg-[#F2EAE2] p-1 mb-6 border border-[#D9C3B0]">
              <TabsTrigger 
                value="tasy" 
                className="data-[state=active]:bg-[#3C1810] data-[state=active]:text-[#FFF8E8] data-[state=active]:shadow-sm rounded-lg font-bold text-[11px] uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
              >
                <UserCheck className="h-3.5 w-3.5" /> Acesso com Tasy
              </TabsTrigger>
              <TabsTrigger 
                value="local" 
                className="data-[state=active]:bg-[#3C1810] data-[state=active]:text-[#FFF8E8] data-[state=active]:shadow-sm rounded-lg font-bold text-[11px] uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
              >
                <Lock className="h-3.5 w-3.5" /> Acesso sem Tasy
              </TabsTrigger>
            </TabsList>

            {/* ABA 1: ACESSO COM TASY EMR */}
            <TabsContent value="tasy" className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
              <form onSubmit={handleTasySubmit} className="space-y-4">
                <div className="space-y-1.5 group">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-[#7B5D56] ml-1 group-focus-within:text-[#F22233] transition-colors">
                    Usuário do Tasy
                  </Label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7B5D56] group-focus-within:text-[#F22233] transition-colors" />
                    <Input
                      placeholder="Identificador Tasy"
                      className="h-11 border-[#D9C3B0] bg-[#FFF8E8] rounded-xl pl-11 focus:bg-white focus:border-[#F22233] focus:ring-2 focus:ring-[#F22233]/20 transition-all text-[#3C1810] font-medium"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5 group">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-[#7B5D56] ml-1 group-focus-within:text-[#F22233] transition-colors">
                    Senha do Tasy
                  </Label>
                  <div className="relative">
                    <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7B5D56] group-focus-within:text-[#F22233] transition-colors" />
                    <Input
                      type="password"
                      placeholder="••••••••"
                      className="h-11 border-[#D9C3B0] bg-[#FFF8E8] rounded-xl pl-11 focus:bg-white focus:border-[#F22233] focus:ring-2 focus:ring-[#F22233]/20 transition-all text-[#3C1810] font-medium"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-12 rounded-xl font-bold bg-[#3C1810] hover:bg-gradient-to-r hover:from-[#F22233] hover:to-[#732C2C] text-[#FFF8E8] shadow-lg shadow-[#3C1810]/20 active:scale-95 transition-all text-sm font-['Outfit']"
                  disabled={isLoading}
                >
                  {isLoading ? "Validando no Tasy..." : "Entrar no Sistema"}
                </Button>
              </form>
            </TabsContent>

            {/* ABA 2: ACESSO SEM TASY (LOCAL / ADMIN) */}
            <TabsContent value="local" className="space-y-4 animate-in fade-in slide-in-from-left-4 duration-300">
              <form onSubmit={handleLocalSubmit} className="space-y-4">
                <div className="space-y-1.5 group">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-[#7B5D56] ml-1 group-focus-within:text-[#F22233] transition-colors">
                    E-mail Cadastrado
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7B5D56] group-focus-within:text-[#F22233] transition-colors" />
                    <Input
                      type="email"
                      placeholder="seu@email.com"
                      className="h-11 border-[#D9C3B0] bg-[#FFF8E8] rounded-xl pl-11 focus:bg-white focus:border-[#F22233] focus:ring-2 focus:ring-[#F22233]/20 transition-all text-[#3C1810] font-medium"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5 group">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-[#7B5D56] ml-1 group-focus-within:text-[#F22233] transition-colors">
                    Senha Local
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7B5D56] group-focus-within:text-[#F22233] transition-colors" />
                    <Input
                      type="password"
                      placeholder="••••••••"
                      className="h-11 border-[#D9C3B0] bg-[#FFF8E8] rounded-xl pl-11 focus:bg-white focus:border-[#F22233] focus:ring-2 focus:ring-[#F22233]/20 transition-all text-[#3C1810] font-medium"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="bg-[#FFF8E8] rounded-xl border border-[#D9C3B0] p-3">
                  <p className="text-[11px] text-[#7B5D56] leading-tight font-medium">
                    <Activity className="h-3 w-3 inline mr-1 mb-0.5 text-[#F22233]" />
                    Acesso exclusivo para administradores e plantonistas autorizados previamente.
                  </p>
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-12 rounded-xl font-bold bg-[#3C1810] hover:bg-gradient-to-r hover:from-[#F22233] hover:to-[#732C2C] text-[#FFF8E8] shadow-lg shadow-[#3C1810]/20 active:scale-95 transition-all text-sm font-['Outfit']"
                  disabled={isLoading}
                >
                  {isLoading ? "Autenticando Local..." : "Acessar via Login Local"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <CardFooter className="flex flex-col gap-3 pt-3 pb-6">
            <div className="w-full text-center space-y-2 pt-3 border-t border-[#D9C3B0]/50">
              <p className="text-[12px] text-[#7B5D56] font-medium">
                Dificuldades no acesso?{" "}
                <Link to="/request-account" className="text-[#F22233] hover:underline font-bold transition-colors">
                  Solicitar criação de conta
                </Link>
              </p>
            </div>
          </CardFooter>
        </Card>

        {/* Rodapé Fixo Institucional */}
        <div className="absolute bottom-6 left-0 right-0 px-8 text-center space-y-1">
          <p className="text-[11px] sm:text-[12px] text-[#7B5D56] font-medium leading-relaxed max-w-md mx-auto">
            Sistema Sabbaga — Excelência no cuidado e gestão do paciente
          </p>
          <p className="text-[10px] text-[#7B5D56]/80 font-bold tracking-wider">
            © 2026 - TI HSF - Desenvolvido por Carlos Luiz Amaral
          </p>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 🚀 MODAL DE CARREGAMENTO IMERSIVO (Loading State)                    */}
      {/* ==================================================================== */}
      <Dialog open={isLoading}>
        <DialogContent className="sm:max-w-[400px] border-none bg-transparent shadow-none p-0 flex flex-col items-center justify-center gap-6 outline-none pointer-events-none [&>button]:hidden">
          <div className="relative">
            {/* Círculo com Luz Pulsante */}
            <div className="absolute inset-0 bg-[#F22233]/30 rounded-full blur-2xl animate-pulse" />
            
            {/* Spinner Principal Concêntrico */}
            <div className="h-24 w-24 rounded-full border-[3px] border-[#FFF8E8]/20 border-t-[#F22233] animate-spin shadow-2xl relative z-10" />
            
            {/* Ícone de Pulso no Centro */}
            <div className="absolute inset-0 flex items-center justify-center z-20">
              <Activity className="h-8 w-8 text-[#F22233] animate-pulse" />
            </div>
          </div>
          
          <div className="text-center space-y-2 animate-in fade-in slide-in-from-bottom-4 duration-500 relative z-10">
            <h3 className="text-2xl font-['Outfit'] font-black text-white tracking-tight drop-shadow-md">
              Autenticando
            </h3>
            <p className="text-[#FFF8E8]/90 font-medium text-sm animate-pulse">
              {loginType === "tasy" 
                ? "Validando credenciais com Tasy EMR..." 
                : "Validando acesso no ambiente local..."}
            </p>
          </div>
          
          <div className="flex gap-1.5 mt-2">
            <div className="h-1.5 w-1.5 bg-[#F22233] rounded-full animate-bounce [animation-delay:-0.3s]" />
            <div className="h-1.5 w-1.5 bg-[#FFF8E8] rounded-full animate-bounce [animation-delay:-0.15s]" />
            <div className="h-1.5 w-1.5 bg-[#A68C6D] rounded-full animate-bounce" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Login;
```

---

## 8. Guia Rápido de Aplicação em Outro Projeto (Ex: PEP Transplante Renal)

Para aplicar este padrão em um novo projeto:

1. **Copie as Imagens para a pasta `public/`:**
   - `public/logo-hsf-login.png` (ou brasão oficial do HSF).
   - `public/login_composition_final.jpg` (foto hospitalar ou do transplante renal).

2. **Copie o arquivo do componente:**
   - Cole o código acima em `src/pages/Login.tsx`.

3. **Edite a constante `APP_CONFIG` no topo do arquivo:**
   ```ts
   const APP_CONFIG = {
     systemName: "PEP Transplante Renal",
     tagline: "Tecnologia a serviço da vida",
     subtitle: "Prontuário Especializado para Gestão e Cuidado de Transplante Renal.",
     aboutTitle: "Sobre o PEP Transplante Renal",
     aboutDescription: "Plataforma integrada de acompanhamento nefrológico...",
     logoSrc: "/logo-hsf-login.png",
     compositionImageSrc: "/login_transplante_renal.jpg",
     defaultRedirectPath: "/",
   };
   ```

4. **Persistência de Sessão (Contra logout no `Ctrl + F5`):**
   - Certifique-se de que o contexto de autenticação do novo projeto lê `localStorage.getItem("sb-access-token")` na inicialização do app antes de considerar a sessão como vazia.

---

## 9. Checklist de Conformidade Visual HSF

Antes de homologar a tela de login em um novo sistema, confira:

- [ ] A coluna esquerda está oculta em smartphones e visível a partir de `lg:` (1024px)?
- [ ] O card de login possui a borda decorativa superior tricolor (`#F22233` -> `#732C2C` -> `#3C1810`)?
- [ ] Os inputs usam fundo creme `#FFF8E8` com anel de foco vermelho institucional `#F22233`?
- [ ] A alternância de abas (*Acesso com Tasy* vs *Acesso sem Tasy*) funciona com animação suave?
- [ ] O modal de loading imersivo é acionado com spinner concêntrico e mensagem dinâmica?
- [ ] Pressionar `F5` ou `Ctrl + F5` mantém o usuário logado se a sessão for válida?
