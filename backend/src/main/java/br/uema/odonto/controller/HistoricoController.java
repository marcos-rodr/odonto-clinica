package br.uema.odonto.controller;

import br.uema.odonto.domain.entity.Historico;
import br.uema.odonto.repository.HistoricoRepository;
import br.uema.odonto.service.BackupService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class HistoricoController {

    private final HistoricoRepository historicoRepository;
    private final BackupService backupService;

    public HistoricoController(HistoricoRepository historicoRepository, BackupService backupService) {
        this.historicoRepository = historicoRepository;
        this.backupService = backupService;
    }

    @GetMapping("/historico")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Historico> listar(@RequestParam(required = false) String tabela) {
        if (tabela != null && !tabela.isBlank()) {
            return historicoRepository.findByTabelaAfetadaOrderByDataHoraDesc(tabela);
        }
        return historicoRepository.findAllByOrderByDataHoraDesc();
    }

    @PostMapping("/backup")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, String> gerarBackup() throws IOException {
        String path = backupService.gerarBackup();
        return Map.of("message", "Backup gerado com sucesso", "arquivo", path);
    }
}
