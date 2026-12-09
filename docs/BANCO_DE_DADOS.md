# Documentação do Banco de Dados (`DER_p2.mwb`)

O banco de dados `clinica_odontologica` implementa integralmente o diagrama `DER_p2.mwb` em MySQL 8.0 (`database/schema.sql`).

## Tabelas (20)

| Módulo | Tabela | Descrição |
| :--- | :--- | :--- |
| **Auth** | `perfis` | Perfis de acesso (`ADMIN`, `DENTISTA`, `RECEPCIONISTA`) |
| **Auth** | `usuarios` | Contas individuais com senha em hash BCrypt e status `ativo` |
| **Auditoria** | `historico` | Log imutável (`INSERT`, `UPDATE`, `DELETE`) com JSON antes/depois |
| **Pacientes** | `pacientes` | Cadastro completo com `cpf` único, `convenio` e `condicoes_especificas` |
| **Prontuário** | `prontuarios` | Prontuário único por paciente (`paciente_id` UNIQUE) |
| **Prontuário** | `registros_clinicos` | Evoluções clínicas vinculadas a prontuário, procedimento e tratamento |
| **Prontuário** | `anexos_prontuario` | Metadados de arquivos anexados (imagens, PDFs, raio-X) |
| **Equipe** | `especialidades` | Especialidades odontológicas (`nome` UNIQUE) |
| **Equipe** | `dentistas` | Dentistas com `cro` e `cpf` únicos e vínculo a `especialidades` |
| **Clínica** | `clinicas` | Unidades com `horario_abertura` (07:00) e `horario_fechamento` (20:00) |
| **Serviços** | `procedimentos` | Procedimentos com `quantidade_periodos` (1 período = 30 min) |
| **Farmácia** | `medicamentos` | Cadastro independente de medicamentos |
| **Tratamentos** | `tratamentos` | Planos de tratamento vinculados a um paciente |
| **Tratamentos** | `tratamento_procedimentos` | Associação N:N entre tratamentos e procedimentos |
| **Tratamentos** | `tratamento_medicamentos` | Associação opcional N:N entre tratamentos e medicamentos com `observacao` |
| **Agenda** | `agendamentos` | Agendamentos com status `AGENDADO`, `REALIZADO` ou `CANCELADO` |
| **Estoque** | `insumos` | Materiais odontológicos com `unidade_medida` e `quantidade_minima` |
| **Estoque** | `estoque_lotes` | Lotes com quantidade fracionária (`DECIMAL(10,3)`), validade e `data_aviso` |
| **Alertas** | `destinatarios_alertas` | E-mails configurados para receber alertas de estoque baixo |
| **Alertas** | `alertas_estoque` | Registro de envios (`ENVIADO`, `FALHOU`, `PENDENTE`) e tentativas |

## View

- **`vw_estoque_insumos`**: Agrupa os lotes válidos (`data_validade >= CURDATE()`) por insumo, somando a `quantidade_disponivel`.

## Triggers MySQL

1. **`calcular_duracao_agendamento`** (`BEFORE INSERT ON agendamentos`): Soma `quantidade_periodos` dos procedimentos do tratamento e define `NEW.data_hora_fim = DATE_ADD(NEW.data_hora_inicio, INTERVAL (total_periodos * 30) MINUTE)`.
2. **`verificar_conflito_agendamento`** (`BEFORE INSERT ON agendamentos`): Valida horário de funcionamento da clínica e impede sobreposição de horários na mesma clínica para agendamentos não cancelados.
3. **`calcular_data_aviso`** (`BEFORE INSERT ON estoque_lotes`): Calcula `NEW.data_aviso = DATE_SUB(NEW.data_validade, INTERVAL NEW.prazo_aviso_dias DAY)`.
4. **`atualizar_data_aviso`** (`BEFORE UPDATE ON estoque_lotes`): Recalcula `NEW.data_aviso` ao atualizar validade ou prazo de aviso.
