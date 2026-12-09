# OdontoCare — Sistema para Clínica Odontológica

Aplicação Full-Stack desenvolvida com **Java 21 + Spring Boot 3**, **Angular 18** e **MySQL 8.0** (com suporte a perfil **H2** em memória para execução imediata), seguindo integralmente o **Documento de Requisitos** e o modelo entidade-relacionamento **DER_p2.mwb**.

---

## Tecnologias Utilizadas

- **Backend:** Java 21, Spring Boot 3.3.5, Spring Data JPA, Spring Security (JWT + BCrypt), Spring Mail, SpringDoc OpenAPI (Swagger)
- **Frontend:** Angular 18 (Standalone Components, Signals, Reactive/Template Forms, HTTP Interceptor & Auth Guard)
- **Banco de Dados:** MySQL 8.0 (`database/schema.sql` e `database/seed.sql`) com triggers, views e índices do `DER_p2.mwb` + H2 (modo MySQL) para desenvolvimento rápido e testes automatizados
- **Infraestrutura:** Docker Compose (MySQL 8.0 + MailHog para testes de e-mail)

---

## Estrutura do Projeto

```
odonto/
├── database/
│   ├── schema.sql              # DDL completo (20 tabelas, view vw_estoque_insumos e 4 triggers)
│   └── seed.sql                # Dados iniciais (perfis, usuários, clínicas, procedimentos, insumos)
├── backend/                    # API REST Spring Boot (Java 21 + Maven)
│   ├── src/main/java/br/uema/odonto/
│   │   ├── config/             # DataInitializer (seed automático)
│   │   ├── controller/         # Endpoints REST com controle de acesso por perfil
│   │   ├── domain/entity/      # Entidades JPA mapeadas para o schema MySQL
│   │   ├── dto/                # DTOs de requisição e resposta
│   │   ├── exception/          # Tratamento global de erros
│   │   ├── repository/         # Repositórios Spring Data JPA
│   │   ├── security/           # JWT, Filtro de Autenticação e SecurityConfig
│   │   └── service/            # Regras de negócio, auditoria, alertas de estoque e backup
│   └── src/test/java/          # Testes de integração automatizados
├── frontend/                   # Aplicação SPA Angular 18
│   └── src/app/
│       ├── core/               # AuthService, ApiService, AuthGuard, AuthInterceptor
│       ├── layout/             # ShellComponent (sidebar + navegação por perfil)
│       └── pages/              # Dashboard, Pacientes/Prontuário, Agenda, Tratamentos, Estoque, Admin
├── docs/
│   ├── ARQUITETURA.md          # Arquitetura, segurança RBAC e fluxos do sistema
│   ├── BANCO_DE_DADOS.md       # Documentação do DER, tabelas, view e triggers
│   └── API_ENDPOINTS.md        # Referência completa da API REST
└── docker-compose.yml          # MySQL 8.0 + MailHog
```

---

## Como Executar

### 1. Subir MySQL e MailHog (Opcional — ou use o perfil padrão H2)
```bash
docker compose up -d
```

### 2. Executar o Backend (Spring Boot)
Com **H2 em memória** (padrão, sem precisar instalar banco):
```bash
cd backend
mvn spring-boot:run
```
Ou com **MySQL 8.0**:
```bash
cd backend
SPRING_PROFILE=mysql mvn spring-boot:run
```
- API disponível em: `http://localhost:8080`
- Swagger UI (Documentação interativa): `http://localhost:8080/swagger-ui.html`

### 3. Executar o Frontend (Angular)
```bash
cd frontend
npm install
npm start
```
- Aplicação disponível em: `http://localhost:4200`

### 4. Executar Testes Automatizados
```bash
cd backend
mvn test
```

---

## Credenciais de Demonstração

| Perfil | E-mail | Senha | Permissões |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@clinica.com` | `123456` | Acesso total, usuários, clínicas, auditoria e backup |
| **DENTISTA** | `mariana@clinica.com` | `123456` | Pacientes, prontuários, anexos, tratamentos, procedimentos e agenda |
| **RECEPCIONISTA** | `recepcao@clinica.com` | `123456` | Pacientes, dentistas, agenda e consulta de estoque |

---

## Documentação Adicional

- [Arquitetura do Sistema](docs/ARQUITETURA.md)
- [Banco de Dados (DER_p2)](docs/BANCO_DE_DADOS.md)
- [Endpoints da API REST](docs/API_ENDPOINTS.md)
