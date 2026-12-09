# Arquitetura do Sistema — OdontoCare

## 1. Visão Geral
O sistema segue uma arquitetura cliente-servidor desacoplada:
- **Frontend (SPA):** Angular 18 com componentes standalone, roteamento protegido por `authGuard` e injeção automática de token JWT via `authInterceptor`.
- **Backend (API REST):** Spring Boot 3.3.5 (Java 21) organizado em camadas (`controller` → `service` → `repository` → `domain/entity`).
- **Persistência:** MySQL 8.0 (produção) e H2 em modo MySQL (desenvolvimento/testes).

---

## 2. Segurança e Controle de Acesso (B13 / RNF-07 a RNF-11)
- **Autenticação Stateless via JWT:** Ao realizar login (`POST /api/auth/login`), o backend valida as credenciais com `BCryptPasswordEncoder` (senhas nunca armazenadas em texto puro) e emite um token JWT assinado (HS256) contendo `userId`, `email`, `nome` e `perfil`.
- **Autorização por Perfil (RBAC):** Os endpoints utilizam `@PreAuthorize` com os perfis `ADMIN`, `DENTISTA` e `RECEPCIONISTA`:
  - `ADMIN`: acesso irrestrito, incluindo gestão de usuários, clínicas, especialidades, destinatários de alertas, histórico de auditoria e geração de backups.
  - `DENTISTA`: acesso clínico completo a pacientes, prontuários (`registros_clinicos`, `anexos_prontuario`), tratamentos, procedimentos, medicamentos, agenda e estoque.
  - `RECEPCIONISTA`: cadastro/consulta de pacientes, dentistas, agendamentos e consulta de estoque (sem acesso a prontuários clínicos ou auditoria).

---

## 3. Regras de Negócio Principais

### Agenda e Períodos (B3, B11, RN-07 a RN-11)
- Cada **período** equivale a **30 minutos**.
- A duração total de um agendamento é calculada automaticamente pela soma dos períodos de todos os procedimentos associados ao tratamento multiplicada por 30 minutos (`data_hora_fim = data_hora_inicio + total_periodos * 30 min`).
- O sistema valida o horário de funcionamento da clínica (padrão `07:00` às `20:00`, impedindo agendamentos que ultrapassem o fechamento ou mudem de dia).
- O sistema impede agendamentos simultâneos na mesma clínica (exceto se o usuário marcar explicitamente a opção de recurso/cadeira odontológica diferente disponível, conforme RN-11).

### Estoque por Lotes e Alertas por E-mail (B9, B10, B14, RN-13 a RN-28)
- **Medicamentos** (farmácia) e **Insumos** (materiais odontológicos) possuem cadastros independentes.
- Os insumos são controlados por **lotes** (`estoque_lotes`) com suporte a **quantidades fracionárias** (`DECIMAL(10,3)`).
- Cada lote calcula automaticamente `data_aviso = data_validade - prazo_aviso_dias` (padrão 20 dias).
- O estoque disponível de cada insumo considera apenas lotes não vencidos (`data_validade >= hoje`).
- Quando a quantidade disponível atinge ou fica abaixo da `quantidade_minima`, o `EstoqueService` (acionado em movimentações e via `@Scheduled`) envia e-mails aos destinatários ativos respeitando um período de cooldown (24h padrão) para evitar spam (RN-27), registrando status `ENVIADO` ou `FALHOU` e permitindo reenvio manual.

### Histórico de Auditoria e Backup (B12, RNF-01, RNF-02, RNF-09)
- Operações de `INSERT`, `UPDATE` e `DELETE` em pacientes, prontuários, tratamentos, procedimentos, agendamentos, dentistas, usuários e estoque são registradas automaticamente na tabela `historico` com `usuario_id`, `data_hora`, `dados_anteriores` e `dados_novos`.
- A API expõe apenas consulta (`GET /api/historico`), garantindo imutabilidade dos registros de auditoria.
- O `BackupService` executa backup diário automático às 02:00 (`@Scheduled`) e permite geração sob demanda via `POST /api/backup`.
