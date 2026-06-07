# 🎓 Plataforma de Cursos Online - LAB03 (v2.0 React)

Este projeto é a **migração completa** da plataforma de cursos EAD para **React 19 + TypeScript**, mantendo todas as 14 entidades e regras de negócio da versão anterior, agora com arquitetura baseada em componentes, API REST simulada e tema **Light Mode** com acento índigo.

> 🔁 Versão anterior (Vanilla JS): [plataforma-cursos-ead](https://github.com/rodrigontc21/plataforma-cursos-ead)

---

## 🎯 Objetivo

Migrar a plataforma de ensino a distância de **JavaScript puro** para **React 19 com TypeScript**, aplicando boas práticas de componentização, tipagem estática, validação com Zod e persistência via API REST simulada com `json-server` — mantendo as 14 entidades e todas as regras de negócio.

---

## 📂 Estrutura do Projeto

```text
📁 plataforma-cursos-ead-react/
├── src/
│   ├── components/
│   │   ├── Nav/
│   │   │   └── Nav.tsx                  ← Sidebar de navegação
│   │   └── ConfirmDialog/
│   │       └── ConfirmDialog.tsx        ← Modal de confirmação reutilizável
│   ├── models/
│   │   ├── Usuario.ts                   ← Entidade Usuário (aluno/instrutor)
│   │   ├── Categoria.ts                 ← Entidade Categoria
│   │   ├── Curso.ts                     ← Entidade Curso
│   │   ├── Modulo.ts                    ← Entidade Módulo
│   │   ├── Aula.ts                      ← Entidade Aula
│   │   ├── Matricula.ts                 ← Entidade Matrícula
│   │   ├── ProgressoAula.ts             ← Entidade Progresso de Aula
│   │   ├── Avaliacao.ts                 ← Entidade Avaliação
│   │   ├── Trilha.ts                    ← Entidade Trilha de Aprendizado
│   │   ├── TrilhaCurso.ts               ← Tabela associativa Trilha ↔ Curso
│   │   ├── Certificado.ts               ← Entidade Certificado
│   │   ├── Plano.ts                     ← Entidade Plano de Assinatura
│   │   ├── Assinatura.ts                ← Entidade Assinatura
│   │   └── Pagamento.ts                 ← Entidade Pagamento
│   ├── services/
│   │   ├── usuarioService.ts
│   │   ├── categoriaService.ts
│   │   ├── cursoService.ts
│   │   ├── moduloService.ts
│   │   ├── aulaService.ts
│   │   ├── matriculaService.ts
│   │   ├── progressoAulaService.ts
│   │   ├── avaliacaoService.ts
│   │   ├── trilhaService.ts
│   │   ├── trilhaCursoService.ts
│   │   ├── certificadoService.ts
│   │   ├── planoService.ts
│   │   ├── assinaturaService.ts
│   │   └── pagamentoService.ts
│   ├── pages/
│   │   ├── HomePages/HomePage.tsx       ← Dashboard com KPIs
│   │   ├── UsuarioPages/UsuarioPage.tsx ← Gestão de usuários e matrículas
│   │   ├── AcademicoPages/AcademicoPage.tsx ← Categorias, cursos e avaliações
│   │   ├── ConteudoPages/ConteudoPage.tsx   ← Módulos e aulas
│   │   ├── TrilhaPages/TrilhaPage.tsx       ← Trilhas de aprendizado
│   │   ├── CertificadoPages/CertificadoPage.tsx ← Certificados e diploma
│   │   └── FinanceiroPages/FinanceiroPage.tsx    ← Planos, assinaturas e pagamentos
│   ├── index.css                        ← Tema Light Mode com CSS Variables
│   ├── main.tsx                         ← Entry point com Bootstrap
│   └── App.tsx                          ← Rotas com React Router
├── db.json                              ← Banco de dados do json-server
├── index.html                           ← HTML base (Vite)
├── package.json                         ← Dependências e scripts
└── README.md                            ← Este arquivo
```

---

## ⚙️ Tecnologias Utilizadas

| Tecnologia | Versão | Uso |
|---|---|---|
| React | 19 | Biblioteca de UI principal |
| TypeScript | 5.9 | Tipagem estática |
| Vite | 7 | Bundler e dev server |
| React Router DOM | 7 | Roteamento client-side |
| Bootstrap | 5.3 | Layout responsivo |
| Bootstrap Icons | 1.13 | Ícones da interface |
| Lucide React | 0.511 | Ícones dos cards e KPIs |
| Zod | 4 | Validação de formulários |
| json-server | 1.0.0-beta | API REST simulada |
| uuid | 11 | Geração de IDs únicos |

---

## 🧪 Funcionalidades

### 👤 Usuários
- **Cadastrar Usuário:** Registro com nome, e-mail, senha e perfil (Aluno ou Instrutor).
- **Listar Usuários:** Tabela com badge de perfil e lista de matrículas por aluno.
- **Remover Usuário:** Exclusão em cascata — remove matrículas, assinaturas, pagamentos, progressos, certificados e avaliações vinculadas.
- **Validações:** E-mail único, formato de e-mail, senha mínima de 4 caracteres.

### 🎓 Acadêmico
- **Categorias:** CRUD completo com validação de nome único.
- **Cursos:** Cadastro vinculando instrutor e categoria, com nível e carga horária.
- **Matrículas:** Associação de alunos a cursos com controle de duplicatas.
- **Avaliações:** Apenas alunos matriculados no curso podem avaliar.
- **Exclusão em cascata:** Remover um curso apaga módulos, aulas, progressos, matrículas, certificados, avaliações e trilhas vinculadas.

### 📚 Conteúdo
- **Módulos:** Organização hierárquica por curso com ordenação.
- **Aulas:** Cadastro por módulo com tipo (Vídeo, Texto ou Quiz), URL e duração.
- **Exclusão em cascata:** Remover módulo ou aula apaga progressos relacionados.

### 🗺️ Trilhas
- **Trilhas de Aprendizado:** Agrupamento de cursos com ordenação personalizada.

### 🏆 Certificados
- **Emissão Automática:** Gerado após conclusão de 100% das aulas do curso.
- **Diploma Visual:** Layout de diploma com código de verificação único `CERT-XXXXXXXX`.
- **Desenvolvido por Rodrigo Vieira** exibido no rodapé do diploma.

### 💳 Financeiro
- **Planos:** CRUD de planos com preço e duração em dias.
- **Assinaturas:** Vinculadas apenas a alunos, com simulador de pagamento.
- **Pagamentos:** Registro com método (PIX, Cartão ou Boleto) e ID de transação.
- **Exclusão em cascata:** Remover plano apaga assinaturas e pagamentos vinculados.

---

## 🗄️ Armazenamento de Dados

- **API REST simulada com `json-server`:**
  - Cada entidade tem seu endpoint em `http://localhost:3001/<entidade>`.
  - Dados persistidos em `db.json` na raiz do projeto.
  - Services encapsulam todas as chamadas HTTP (GET, POST, PUT, DELETE).
  - Exclusões em cascata tratadas manualmente nas pages, pois o json-server não propaga deletes automaticamente.

---

## 📈 Resultados

- Interface 100% responsiva com paleta Light Mode e acento índigo.
- 14 entidades implementadas com relacionamentos, validações e exclusões em cascata.
- CRUD completo em todos os módulos.
- Regras de negócio: matrículas duplicadas bloqueadas, avaliação só para alunos matriculados, certificado só após conclusão total, planos e assinaturas exclusivos de alunos.
- Arquitetura em camadas: `models → services → pages`.

---

## 📌 Melhorias em relação à v1 (Vanilla JS)

- Migração completa de HTML/JS puro para React 19 + TypeScript
- Persistência via API REST (`json-server`) no lugar do `localStorage`
- Validação tipada com Zod v4
- Exclusões em cascata implementadas em todos os módulos
- Filtro de perfil: avaliações e planos restritos a alunos
- Tema Light Mode com variáveis CSS customizadas

---

## 📃 Como Executar

**1. Clone este repositório**
```bash
git clone https://github.com/rodrigontc21/plataforma-cursos-ead-react.git
```

**2. Acesse a pasta do projeto**
```bash
cd plataforma-cursos-ead-react
```

**3. Instale as dependências**
```bash
npm install
```

**4. Inicie os dois servidores** (em terminais separados)

| Terminal | Comando | URL |
|---|---|---|
| Frontend (Vite) | `npm run dev` | `http://localhost:5173` |
| API (json-server) | `npm run server` | `http://localhost:3001` |

> ⚠️ Os dois servidores precisam estar rodando ao mesmo tempo para o sistema funcionar.

---

## 👤 Autor

**Rodrigo Vieira** — Estudante

---

## 📝 Licença

Projeto desenvolvido com fins didáticos e acadêmicos.  
Uso livre para estudos e aprimoramento de portfólio.
