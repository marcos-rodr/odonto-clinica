-- ============================================================================
-- Flyway V1 - Sistema para Clínica Odontológica - Schema Base (DER_p2.mwb)
-- Banco de Dados: MySQL 8.0+
--
-- Migração versionada: NUNCA edite este arquivo depois de aplicado.
-- Alterações de schema entram em um novo arquivo V<n>__descricao.sql.
-- O banco (e seu charset/collation padrão) é criado pelo container `db`,
-- por isso não há CREATE DATABASE / USE aqui.
-- ============================================================================

-- 1. Perfis de Acesso
CREATE TABLE IF NOT EXISTS `perfis` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(50) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_perfis_nome` (`nome`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Usuários
CREATE TABLE IF NOT EXISTS `usuarios` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `senha` VARCHAR(255) NOT NULL,
  `perfil_id` INT NOT NULL,
  `ativo` TINYINT(1) DEFAULT 1,
  `criado_em` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_usuarios_email` (`email`),
  KEY `idx_usuarios_perfil` (`perfil_id`),
  CONSTRAINT `fk_usuarios_perfil` FOREIGN KEY (`perfil_id`) REFERENCES `perfis` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Histórico de Auditoria
CREATE TABLE IF NOT EXISTS `historico` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `usuario_id` INT DEFAULT NULL,
  `tabela_afetada` VARCHAR(100) NOT NULL,
  `registro_id` INT NOT NULL,
  `tipo_acao` ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
  `descricao` TEXT DEFAULT NULL,
  `dados_anteriores` JSON DEFAULT NULL,
  `dados_novos` JSON DEFAULT NULL,
  `data_hora` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_historico_usuario` (`usuario_id`),
  KEY `idx_historico_tabela` (`tabela_afetada`, `registro_id`),
  CONSTRAINT `fk_historico_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Pacientes
CREATE TABLE IF NOT EXISTS `pacientes` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(150) NOT NULL,
  `cpf` VARCHAR(14) NOT NULL,
  `data_nascimento` DATE NOT NULL,
  `genero` VARCHAR(30) DEFAULT NULL,
  `email` VARCHAR(150) DEFAULT NULL,
  `celular` VARCHAR(20) DEFAULT NULL,
  `endereco` VARCHAR(255) DEFAULT NULL,
  `convenio` VARCHAR(100) DEFAULT NULL,
  `condicoes_especificas` TEXT DEFAULT NULL,
  `criado_em` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_pacientes_cpf` (`cpf`),
  KEY `idx_pacientes_nome` (`nome`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Prontuários
CREATE TABLE IF NOT EXISTS `prontuarios` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `paciente_id` INT NOT NULL,
  `data_criacao` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_prontuarios_paciente` (`paciente_id`),
  CONSTRAINT `fk_prontuarios_paciente` FOREIGN KEY (`paciente_id`) REFERENCES `pacientes` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Anexos do Prontuário
CREATE TABLE IF NOT EXISTS `anexos_prontuario` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `prontuario_id` INT NOT NULL,
  `nome_arquivo` VARCHAR(255) NOT NULL,
  `caminho_arquivo` VARCHAR(500) NOT NULL,
  `tipo_arquivo` VARCHAR(50) DEFAULT NULL,
  `data_upload` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_anexos_prontuario` (`prontuario_id`),
  CONSTRAINT `fk_anexos_prontuario` FOREIGN KEY (`prontuario_id`) REFERENCES `prontuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Especialidades
CREATE TABLE IF NOT EXISTS `especialidades` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_especialidades_nome` (`nome`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Dentistas
CREATE TABLE IF NOT EXISTS `dentistas` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(150) NOT NULL,
  `cro` VARCHAR(30) NOT NULL,
  `cpf` VARCHAR(14) NOT NULL,
  `telefone` VARCHAR(20) DEFAULT NULL,
  `endereco` VARCHAR(255) DEFAULT NULL,
  `especialidade_id` INT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_dentistas_cro` (`cro`),
  UNIQUE KEY `uk_dentistas_cpf` (`cpf`),
  KEY `idx_dentistas_especialidade` (`especialidade_id`),
  CONSTRAINT `fk_dentistas_especialidade` FOREIGN KEY (`especialidade_id`) REFERENCES `especialidades` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Clínicas
CREATE TABLE IF NOT EXISTS `clinicas` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(150) NOT NULL,
  `endereco` VARCHAR(255) NOT NULL,
  `horario_abertura` TIME DEFAULT '07:00:00',
  `horario_fechamento` TIME DEFAULT '20:00:00',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Procedimentos
CREATE TABLE IF NOT EXISTS `procedimentos` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(150) NOT NULL,
  `quantidade_periodos` INT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Medicamentos (Independente dos insumos)
CREATE TABLE IF NOT EXISTS `medicamentos` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(150) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Tratamentos
CREATE TABLE IF NOT EXISTS `tratamentos` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `paciente_id` INT NOT NULL,
  `descricao` TEXT DEFAULT NULL,
  `data_inicio` DATE NOT NULL,
  `data_fim` DATE DEFAULT NULL,
  `status` VARCHAR(30) DEFAULT 'EM_ANDAMENTO',
  PRIMARY KEY (`id`),
  KEY `idx_tratamentos_paciente` (`paciente_id`),
  CONSTRAINT `fk_tratamentos_paciente` FOREIGN KEY (`paciente_id`) REFERENCES `pacientes` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Tratamento x Procedimentos
CREATE TABLE IF NOT EXISTS `tratamento_procedimentos` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `tratamento_id` INT NOT NULL,
  `procedimento_id` INT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tratamento_procedimento` (`tratamento_id`, `procedimento_id`),
  KEY `idx_tp_procedimento` (`procedimento_id`),
  CONSTRAINT `fk_tp_tratamento` FOREIGN KEY (`tratamento_id`) REFERENCES `tratamentos` (`id`),
  CONSTRAINT `fk_tp_procedimento` FOREIGN KEY (`procedimento_id`) REFERENCES `procedimentos` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Tratamento x Medicamentos
CREATE TABLE IF NOT EXISTS `tratamento_medicamentos` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `tratamento_id` INT NOT NULL,
  `medicamento_id` INT NOT NULL,
  `observacao` TEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_tm_tratamento` (`tratamento_id`),
  KEY `idx_tm_medicamento` (`medicamento_id`),
  CONSTRAINT `fk_tm_tratamento` FOREIGN KEY (`tratamento_id`) REFERENCES `tratamentos` (`id`),
  CONSTRAINT `fk_tm_medicamento` FOREIGN KEY (`medicamento_id`) REFERENCES `medicamentos` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Registros Clínicos
CREATE TABLE IF NOT EXISTS `registros_clinicos` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `prontuario_id` INT NOT NULL,
  `procedimento_id` INT DEFAULT NULL,
  `tratamento_id` INT DEFAULT NULL,
  `descricao` TEXT NOT NULL,
  `data_registro` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_rc_prontuario` (`prontuario_id`),
  KEY `idx_rc_procedimento` (`procedimento_id`),
  KEY `idx_rc_tratamento` (`tratamento_id`),
  CONSTRAINT `fk_rc_prontuario` FOREIGN KEY (`prontuario_id`) REFERENCES `prontuarios` (`id`),
  CONSTRAINT `fk_rc_procedimento` FOREIGN KEY (`procedimento_id`) REFERENCES `procedimentos` (`id`),
  CONSTRAINT `fk_rc_tratamento` FOREIGN KEY (`tratamento_id`) REFERENCES `tratamentos` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Agendamentos
CREATE TABLE IF NOT EXISTS `agendamentos` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `paciente_id` INT NOT NULL,
  `clinica_id` INT NOT NULL,
  `dentista_id` INT NOT NULL,
  `tratamento_id` INT NOT NULL,
  `data_hora_inicio` DATETIME NOT NULL,
  `data_hora_fim` DATETIME NOT NULL,
  `status` ENUM('AGENDADO', 'REALIZADO', 'CANCELADO') DEFAULT 'AGENDADO',
  `criado_em` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_agendamentos_paciente` (`paciente_id`),
  KEY `idx_agendamentos_clinica` (`clinica_id`),
  KEY `idx_agendamentos_dentista` (`dentista_id`),
  KEY `idx_agendamentos_tratamento` (`tratamento_id`),
  CONSTRAINT `fk_agendamentos_paciente` FOREIGN KEY (`paciente_id`) REFERENCES `pacientes` (`id`),
  CONSTRAINT `fk_agendamentos_clinica` FOREIGN KEY (`clinica_id`) REFERENCES `clinicas` (`id`),
  CONSTRAINT `fk_agendamentos_dentista` FOREIGN KEY (`dentista_id`) REFERENCES `dentistas` (`id`),
  CONSTRAINT `fk_agendamentos_tratamento` FOREIGN KEY (`tratamento_id`) REFERENCES `tratamentos` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Insumos
CREATE TABLE IF NOT EXISTS `insumos` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(150) NOT NULL,
  `unidade_medida` VARCHAR(30) NOT NULL,
  `quantidade_minima` DECIMAL(10,3) NOT NULL DEFAULT 0.000,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. Estoque Lotes
CREATE TABLE IF NOT EXISTS `estoque_lotes` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `insumo_id` INT NOT NULL,
  `quantidade_disponivel` DECIMAL(10,3) NOT NULL DEFAULT 0.000,
  `data_validade` DATE NOT NULL,
  `prazo_aviso_dias` INT NOT NULL DEFAULT 20,
  `data_aviso` DATE DEFAULT NULL,
  `criado_em` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_lotes_insumo` (`insumo_id`),
  CONSTRAINT `fk_lotes_insumo` FOREIGN KEY (`insumo_id`) REFERENCES `insumos` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. Destinatários de Alertas
CREATE TABLE IF NOT EXISTS `destinatarios_alertas` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(150) NOT NULL,
  `ativo` TINYINT(1) DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_destinatarios_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. Alertas de Estoque
CREATE TABLE IF NOT EXISTS `alertas_estoque` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `insumo_id` INT NOT NULL,
  `destinatario_id` INT NOT NULL,
  `quantidade_disponivel` DECIMAL(10,3) NOT NULL,
  `quantidade_minima` DECIMAL(10,3) NOT NULL,
  `data_hora` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `status` ENUM('ENVIADO', 'FALHOU', 'PENDENTE') DEFAULT 'PENDENTE',
  `tentativas` INT DEFAULT 0,
  `ultima_tentativa` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_alertas_insumo` (`insumo_id`),
  KEY `idx_alertas_destinatario` (`destinatario_id`),
  CONSTRAINT `fk_alertas_insumo` FOREIGN KEY (`insumo_id`) REFERENCES `insumos` (`id`),
  CONSTRAINT `fk_alertas_destinatario` FOREIGN KEY (`destinatario_id`) REFERENCES `destinatarios_alertas` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- VIEW: vw_estoque_insumos
-- ============================================================================
CREATE OR REPLACE VIEW `vw_estoque_insumos` AS
SELECT
    i.id AS id,
    i.nome AS nome,
    i.unidade_medida AS unidade_medida,
    i.quantidade_minima AS quantidade_minima,
    COALESCE(SUM(CASE WHEN e.data_validade >= CURDATE() THEN e.quantidade_disponivel ELSE 0 END), 0) AS quantidade_disponivel
FROM insumos i
LEFT JOIN estoque_lotes e ON i.id = e.insumo_id
GROUP BY i.id, i.nome, i.unidade_medida, i.quantidade_minima;

-- ============================================================================
-- TRIGGERS
-- ============================================================================
DELIMITER $$

DROP TRIGGER IF EXISTS `calcular_duracao_agendamento`$$
CREATE TRIGGER `calcular_duracao_agendamento`
BEFORE INSERT ON `agendamentos`
FOR EACH ROW
BEGIN
    DECLARE total_periodos INT DEFAULT 0;

    SELECT COALESCE(SUM(p.quantidade_periodos), 0)
    INTO total_periodos
    FROM tratamento_procedimentos tp
    INNER JOIN procedimentos p ON tp.procedimento_id = p.id
    WHERE tp.tratamento_id = NEW.tratamento_id;

    IF total_periodos <= 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'O tratamento precisa possuir procedimentos cadastrados';
    END IF;

    SET NEW.data_hora_fim = DATE_ADD(NEW.data_hora_inicio, INTERVAL (total_periodos * 30) MINUTE);
END$$

DROP TRIGGER IF EXISTS `verificar_conflito_agendamento`$$
CREATE TRIGGER `verificar_conflito_agendamento`
BEFORE INSERT ON `agendamentos`
FOR EACH ROW
BEGIN
    DECLARE conflitos INT DEFAULT 0;
    DECLARE abertura TIME;
    DECLARE fechamento TIME;

    SELECT horario_abertura, horario_fechamento
    INTO abertura, fechamento
    FROM clinicas
    WHERE id = NEW.clinica_id;

    IF TIME(NEW.data_hora_inicio) < abertura
       OR TIME(NEW.data_hora_fim) > fechamento
       OR DATE(NEW.data_hora_inicio) <> DATE(NEW.data_hora_fim)
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Agendamento fora do horario de funcionamento';
    END IF;

    SELECT COUNT(*)
    INTO conflitos
    FROM agendamentos a
    WHERE a.clinica_id = NEW.clinica_id
      AND a.status <> 'CANCELADO'
      AND a.data_hora_inicio < NEW.data_hora_fim
      AND a.data_hora_fim > NEW.data_hora_inicio;

    IF conflitos > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Ja existe um agendamento neste horario';
    END IF;
END$$

DROP TRIGGER IF EXISTS `calcular_data_aviso`$$
CREATE TRIGGER `calcular_data_aviso`
BEFORE INSERT ON `estoque_lotes`
FOR EACH ROW
BEGIN
    SET NEW.data_aviso = DATE_SUB(NEW.data_validade, INTERVAL NEW.prazo_aviso_dias DAY);
END$$

DROP TRIGGER IF EXISTS `atualizar_data_aviso`$$
CREATE TRIGGER `atualizar_data_aviso`
BEFORE UPDATE ON `estoque_lotes`
FOR EACH ROW
BEGIN
    SET NEW.data_aviso = DATE_SUB(NEW.data_validade, INTERVAL NEW.prazo_aviso_dias DAY);
END$$

DELIMITER ;
