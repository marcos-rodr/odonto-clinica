-- ============================================================================
-- Dados iniciais (Seed) - Sistema para Clínica Odontológica
-- ============================================================================
USE `clinica_odontologica`;

INSERT IGNORE INTO `perfis` (`id`, `nome`) VALUES
  (1, 'ADMIN'),
  (2, 'DENTISTA'),
  (3, 'RECEPCIONISTA');

-- Senha padrão para todos os usuários de demonstração: "123456" (BCrypt)
INSERT IGNORE INTO `usuarios` (`id`, `nome`, `email`, `senha`, `perfil_id`, `ativo`) VALUES
  (1, 'Administrador Sistema', 'admin@clinica.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 1, 1),
  (2, 'Dra. Mariana Silva', 'mariana@clinica.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 2, 1),
  (3, 'Carlos Recepção', 'recepcao@clinica.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 3, 1);

INSERT IGNORE INTO `especialidades` (`id`, `nome`) VALUES
  (1, 'Endodontia'),
  (2, 'Implantodontia'),
  (3, 'Ortodontia'),
  (4, 'Dentística');

INSERT IGNORE INTO `clinicas` (`id`, `nome`, `endereco`, `horario_abertura`, `horario_fechamento`) VALUES
  (1, 'Clínica Odonto Central', 'Av. Colares Moreira, 100 - São Luís/MA', '07:00:00', '20:00:00'),
  (2, 'Clínica Odonto Renascença', 'Rua das Flores, 250 - São Luís/MA', '07:00:00', '20:00:00');

INSERT IGNORE INTO `dentistas` (`id`, `nome`, `cro`, `cpf`, `telefone`, `endereco`, `especialidade_id`) VALUES
  (1, 'Dra. Mariana Silva', 'CRO-MA-1234', '111.111.111-11', '(98) 99999-1111', 'Rua A, 10', 1),
  (2, 'Dr. Roberto Souza', 'CRO-MA-5678', '222.222.222-22', '(98) 99999-2222', 'Rua B, 20', 2);

INSERT IGNORE INTO `procedimentos` (`id`, `nome`, `quantidade_periodos`) VALUES
  (1, 'Limpeza e Profilaxia', 1),
  (2, 'Clareamento Dental', 2),
  (3, 'Tratamento de Canal', 3),
  (4, 'Implante Dentário', 4);

INSERT IGNORE INTO `medicamentos` (`id`, `nome`) VALUES
  (1, 'Amoxicilina 500mg'),
  (2, 'Ibuprofeno 600mg'),
  (3, 'Dipirona 500mg');

INSERT IGNORE INTO `insumos` (`id`, `nome`, `unidade_medida`, `quantidade_minima`) VALUES
  (1, 'Resina Composta A2', 'g', 10.000),
  (2, 'Anestésico Lidocaína 2%', 'caixa', 5.000),
  (3, 'Luvas de Procedimento M', 'caixa', 8.000);

INSERT IGNORE INTO `destinatarios_alertas` (`id`, `email`, `ativo`) VALUES
  (1, 'estoque@clinica.com', 1),
  (2, 'admin@clinica.com', 1);
