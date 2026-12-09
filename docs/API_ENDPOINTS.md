# Referência da API REST

A documentação interativa completa (OpenAPI 3 / Swagger) está disponível em `http://localhost:8080/swagger-ui.html` quando o backend estiver em execução.

Todas as rotas (exceto `/api/auth/login` e `/api/auth/logout`) exigem cabeçalho `Authorization: Bearer <token>`.

| Recurso | Métodos Principais | Descrição |
| :--- | :--- | :--- |
| `/api/auth` | `POST /login`, `POST /logout`, `GET /me` | Autenticação JWT e sessão |
| `/api/pacientes` | `GET ?busca=`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` | Gestão de pacientes (busca por nome ou CPF) |
| `/api/prontuarios` | `GET /paciente/{id}`, `GET/POST /{id}/registros`, `GET/POST /{id}/anexos`, `GET /anexos/{id}/download`, `DELETE /anexos/{id}` | Prontuário, registros clínicos e anexos |
| `/api/tratamentos` | `GET ?pacienteId=`, `POST`, `PUT /{id}`, `DELETE /{id}` | Tratamentos com procedimentos e medicamentos |
| `/api/agendamentos` | `GET ?clinicaId=&data=`, `POST`, `PUT /{id}`, `PATCH /{id}/cancelar`, `PATCH /{id}/realizar` | Agenda com cálculo automático e validação de conflitos |
| `/api/procedimentos` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` | Procedimentos e períodos de 30 min |
| `/api/medicamentos` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` | Medicamentos (independente de insumos) |
| `/api/dentistas` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` | Dentistas (CRO e CPF únicos) |
| `/api/especialidades` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` | Especialidades odontológicas |
| `/api/clinicas` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` | Clínicas e horários de funcionamento |
| `/api/insumos` | `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` | Cadastro de insumos e quantidade mínima |
| `/api/estoque` | `GET`, `GET /vencendo`, `POST /insumos/{id}/lotes`, `PUT /lotes/{id}`, `DELETE /lotes/{id}` | Estoque agrupado, lotes e validades |
| `/api/alertas-estoque` | `GET`, `POST /verificar`, `POST /{id}/reenviar` | Histórico de alertas e reenvio manual |
| `/api/destinatarios-alertas` | `GET`, `POST`, `DELETE /{id}` | E-mails destinatários de alertas |
| `/api/usuarios` | `GET`, `POST`, `PUT /{id}`, `PATCH /{id}/desativar` | Contas de usuário (ADMIN) |
| `/api/historico` | `GET ?tabela=` | Auditoria somente leitura (ADMIN) |
| `/api/backup` | `POST` | Geração manual de backup JSON (ADMIN) |
