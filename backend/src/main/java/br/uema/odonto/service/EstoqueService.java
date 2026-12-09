package br.uema.odonto.service;

import br.uema.odonto.domain.entity.*;
import br.uema.odonto.dto.EstoqueAgrupadoResponse;
import br.uema.odonto.exception.BusinessException;
import br.uema.odonto.exception.ResourceNotFoundException;
import br.uema.odonto.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class EstoqueService {

    private static final Logger log = LoggerFactory.getLogger(EstoqueService.class);

    private final InsumoRepository insumoRepository;
    private final EstoqueLoteRepository loteRepository;
    private final DestinatarioAlertaRepository destinatarioRepository;
    private final AlertaEstoqueRepository alertaRepository;
    private final HistoricoService historicoService;
    private final JavaMailSender mailSender;
    private final int cooldownHoras;

    public EstoqueService(
            InsumoRepository insumoRepository,
            EstoqueLoteRepository loteRepository,
            DestinatarioAlertaRepository destinatarioRepository,
            AlertaEstoqueRepository alertaRepository,
            HistoricoService historicoService,
            JavaMailSender mailSender,
            @Value("${app.alerta.cooldown-horas:24}") int cooldownHoras) {
        this.insumoRepository = insumoRepository;
        this.loteRepository = loteRepository;
        this.destinatarioRepository = destinatarioRepository;
        this.alertaRepository = alertaRepository;
        this.historicoService = historicoService;
        this.mailSender = mailSender;
        this.cooldownHoras = cooldownHoras;
    }

    // --- Insumos ---
    public List<Insumo> listarInsumos() {
        return insumoRepository.findAll();
    }

    @Transactional
    public Insumo criarInsumo(Insumo insumo) {
        validarInsumo(insumo);
        Insumo salvo = insumoRepository.save(insumo);
        historicoService.registrar("insumos", salvo.getId(), Historico.TipoAcao.INSERT,
                "Cadastro de insumo: " + salvo.getNome(), null, salvo);
        return salvo;
    }

    @Transactional
    public Insumo atualizarInsumo(Integer id, Insumo dados) {
        Insumo existente = insumoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insumo não encontrado: " + id));
        validarInsumo(dados);
        Insumo anterior = new Insumo();
        anterior.setId(existente.getId());
        anterior.setNome(existente.getNome());
        anterior.setUnidadeMedida(existente.getUnidadeMedida());
        anterior.setQuantidadeMinima(existente.getQuantidadeMinima());

        existente.setNome(dados.getNome());
        existente.setUnidadeMedida(dados.getUnidadeMedida());
        existente.setQuantidadeMinima(dados.getQuantidadeMinima());
        Insumo salvo = insumoRepository.save(existente);

        historicoService.registrar("insumos", id, Historico.TipoAcao.UPDATE,
                "Atualização de insumo: " + salvo.getNome(), anterior, salvo);
        verificarEEmitirAlertasParaInsumo(salvo);
        return salvo;
    }

    /**
     * Removes the insumo together with its lotes and alert history; both tables
     * reference insumos by FK, so deleting the insumo alone fails.
     */
    @Transactional
    public void excluirInsumo(Integer id) {
        Insumo existente = insumoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insumo não encontrado: " + id));
        alertaRepository.excluirPorInsumo(id);
        int lotesRemovidos = loteRepository.excluirPorInsumo(id);
        insumoRepository.delete(existente);
        historicoService.registrar("insumos", id, Historico.TipoAcao.DELETE,
                "Exclusão de insumo: " + existente.getNome() + " (" + lotesRemovidos + " lote(s) removido(s))",
                existente, null);
    }

    private void validarInsumo(Insumo insumo) {
        if (insumo.getNome() == null || insumo.getNome().isBlank()) {
            throw new BusinessException("Informe o nome do insumo");
        }
        if (insumo.getUnidadeMedida() == null || insumo.getUnidadeMedida().isBlank()) {
            throw new BusinessException("Informe a unidade de medida do insumo");
        }
        if (insumo.getQuantidadeMinima() == null || insumo.getQuantidadeMinima().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessException("A quantidade mínima não pode ser negativa");
        }
        insumo.setNome(insumo.getNome().trim());
        insumo.setUnidadeMedida(insumo.getUnidadeMedida().trim());
    }

    // --- Estoque Agrupado & Lotes ---
    public List<EstoqueAgrupadoResponse> listarEstoqueAgrupado() {
        LocalDate hoje = LocalDate.now();
        return insumoRepository.findAll().stream().map(insumo -> {
            List<EstoqueLote> lotes = loteRepository.findByInsumoIdOrderByDataValidadeAsc(insumo.getId());
            BigDecimal disponivel = loteRepository.calcularQuantidadeValida(insumo.getId(), hoje);
            if (disponivel == null) disponivel = BigDecimal.ZERO;
            boolean baixo = disponivel.compareTo(insumo.getQuantidadeMinima()) <= 0;
            return new EstoqueAgrupadoResponse(
                    insumo.getId(),
                    insumo.getNome(),
                    insumo.getUnidadeMedida(),
                    insumo.getQuantidadeMinima(),
                    disponivel,
                    baixo,
                    lotes
            );
        }).toList();
    }

    public List<EstoqueLote> listarLotesProximosVencimento() {
        return loteRepository.findLotesProximosVencimento(LocalDate.now());
    }

    @Transactional
    public EstoqueLote adicionarLote(Integer insumoId, EstoqueLote lote) {
        Insumo insumo = insumoRepository.findById(insumoId)
                .orElseThrow(() -> new ResourceNotFoundException("Insumo não encontrado: " + insumoId));
        lote.setInsumo(insumo);
        if (lote.getPrazoAvisoDias() == null) lote.setPrazoAvisoDias(20);
        lote.setDataAviso(lote.getDataValidade().minusDays(lote.getPrazoAvisoDias()));

        EstoqueLote salvo = loteRepository.save(lote);
        historicoService.registrar("estoque_lotes", salvo.getId(), Historico.TipoAcao.INSERT,
                "Entrada de lote para " + insumo.getNome() + " (qtd: " + salvo.getQuantidadeDisponivel() + ")",
                null, salvo);
        verificarEEmitirAlertasParaInsumo(insumo);
        return salvo;
    }

    @Transactional
    public EstoqueLote atualizarLote(Integer loteId, EstoqueLote dados) {
        EstoqueLote existente = loteRepository.findById(loteId)
                .orElseThrow(() -> new ResourceNotFoundException("Lote não encontrado: " + loteId));
        BigDecimal qtdAnterior = existente.getQuantidadeDisponivel();

        if (dados.getQuantidadeDisponivel() != null) {
            if (dados.getQuantidadeDisponivel().compareTo(BigDecimal.ZERO) < 0) {
                throw new BusinessException("Quantidade disponível não pode ser negativa");
            }
            existente.setQuantidadeDisponivel(dados.getQuantidadeDisponivel());
        }
        if (dados.getDataValidade() != null) {
            existente.setDataValidade(dados.getDataValidade());
        }
        if (dados.getPrazoAvisoDias() != null) {
            existente.setPrazoAvisoDias(dados.getPrazoAvisoDias());
        }
        existente.setDataAviso(existente.getDataValidade().minusDays(existente.getPrazoAvisoDias()));

        EstoqueLote salvo = loteRepository.save(existente);
        historicoService.registrar("estoque_lotes", loteId, Historico.TipoAcao.UPDATE,
                "Atualização de lote #" + loteId + " (qtd anterior: " + qtdAnterior + ", nova: " + salvo.getQuantidadeDisponivel() + ")",
                qtdAnterior, salvo.getQuantidadeDisponivel());
        verificarEEmitirAlertasParaInsumo(existente.getInsumo());
        return salvo;
    }

    @Transactional
    public void excluirLote(Integer loteId) {
        EstoqueLote existente = loteRepository.findById(loteId)
                .orElseThrow(() -> new ResourceNotFoundException("Lote não encontrado: " + loteId));
        Insumo insumo = existente.getInsumo();
        loteRepository.delete(existente);
        historicoService.registrar("estoque_lotes", loteId, Historico.TipoAcao.DELETE,
                "Exclusão de lote #" + loteId, existente, null);
        verificarEEmitirAlertasParaInsumo(insumo);
    }

    // --- Destinatários & Alertas ---
    public List<DestinatarioAlerta> listarDestinatarios() {
        return destinatarioRepository.findAll();
    }

    @Transactional
    public DestinatarioAlerta adicionarDestinatario(DestinatarioAlerta d) {
        if (destinatarioRepository.existsByEmailIgnoreCase(d.getEmail())) {
            throw new BusinessException("E-mail já cadastrado nos destinatários");
        }
        return destinatarioRepository.save(d);
    }

    @Transactional
    public void removerDestinatario(Integer id) {
        destinatarioRepository.deleteById(id);
    }

    public List<AlertaEstoque> listarAlertas() {
        return alertaRepository.findAllByOrderByDataHoraDesc();
    }

    @Scheduled(cron = "${app.alerta.cron:0 0 * * * *}")
    public void verificarEstoqueAgendado() {
        for (Insumo insumo : insumoRepository.findAll()) {
            verificarEEmitirAlertasParaInsumo(insumo);
        }
    }

    @Transactional
    public void verificarEEmitirAlertasParaInsumo(Insumo insumo) {
        BigDecimal disponivel = loteRepository.calcularQuantidadeValida(insumo.getId(), LocalDate.now());
        if (disponivel == null) disponivel = BigDecimal.ZERO;

        if (disponivel.compareTo(insumo.getQuantidadeMinima()) <= 0) {
            List<DestinatarioAlerta> destinatarios = destinatarioRepository.findByAtivoTrue();
            LocalDateTime limiteCooldown = LocalDateTime.now().minusHours(cooldownHoras);

            for (DestinatarioAlerta dest : destinatarios) {
                boolean enviadoRecentemente = alertaRepository.existsByInsumoIdAndDestinatarioIdAndStatusAndDataHoraAfter(
                        insumo.getId(), dest.getId(), AlertaEstoque.StatusAlerta.ENVIADO, limiteCooldown);
                if (!enviadoRecentemente) {
                    AlertaEstoque alerta = new AlertaEstoque();
                    alerta.setInsumo(insumo);
                    alerta.setDestinatario(dest);
                    alerta.setQuantidadeDisponivel(disponivel);
                    alerta.setQuantidadeMinima(insumo.getQuantidadeMinima());
                    alerta = alertaRepository.save(alerta);
                    enviarEmailAlerta(alerta);
                }
            }
        }
    }

    @Transactional
    public AlertaEstoque reenviarAlerta(Integer alertaId) {
        AlertaEstoque alerta = alertaRepository.findById(alertaId)
                .orElseThrow(() -> new ResourceNotFoundException("Alerta não encontrado: " + alertaId));
        return enviarEmailAlerta(alerta);
    }

    private AlertaEstoque enviarEmailAlerta(AlertaEstoque alerta) {
        alerta.setTentativas(alerta.getTentativas() + 1);
        alerta.setUltimaTentativa(LocalDateTime.now());
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(alerta.getDestinatario().getEmail());
            msg.setSubject("[Odonto] Alerta de Estoque Baixo: " + alerta.getInsumo().getNome());
            msg.setText(String.format(
                    "Atenção!\n\nO material '%s' atingiu o nível mínimo configurado.\n" +
                    "Quantidade disponível: %s %s\n" +
                    "Quantidade mínima configurada: %s %s\n\n" +
                    "Por favor, providencie a reposição.",
                    alerta.getInsumo().getNome(),
                    alerta.getQuantidadeDisponivel(), alerta.getInsumo().getUnidadeMedida(),
                    alerta.getQuantidadeMinima(), alerta.getInsumo().getUnidadeMedida()
            ));
            mailSender.send(msg);
            alerta.setStatus(AlertaEstoque.StatusAlerta.ENVIADO);
        } catch (Exception e) {
            log.warn("Falha ao enviar e-mail de alerta para {}: {}", alerta.getDestinatario().getEmail(), e.getMessage());
            alerta.setStatus(AlertaEstoque.StatusAlerta.FALHOU);
        }
        return alertaRepository.save(alerta);
    }
}
