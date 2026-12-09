package br.uema.odonto.controller;

import br.uema.odonto.domain.entity.*;
import br.uema.odonto.dto.EstoqueAgrupadoResponse;
import br.uema.odonto.service.EstoqueService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class EstoqueController {

    private final EstoqueService estoqueService;

    public EstoqueController(EstoqueService estoqueService) {
        this.estoqueService = estoqueService;
    }

    // --- Insumos ---
    @GetMapping("/insumos")
    public List<Insumo> listarInsumos() {
        return estoqueService.listarInsumos();
    }

    @PostMapping("/insumos")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA', 'RECEPCIONISTA')")
    public Insumo criarInsumo(@RequestBody Insumo insumo) {
        return estoqueService.criarInsumo(insumo);
    }

    @PutMapping("/insumos/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA', 'RECEPCIONISTA')")
    public Insumo atualizarInsumo(@PathVariable Integer id, @RequestBody Insumo insumo) {
        return estoqueService.atualizarInsumo(id, insumo);
    }

    @DeleteMapping("/insumos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void excluirInsumo(@PathVariable Integer id) {
        estoqueService.excluirInsumo(id);
    }

    // --- Estoque Agrupado & Lotes ---
    @GetMapping("/estoque")
    public List<EstoqueAgrupadoResponse> listarEstoqueAgrupado() {
        return estoqueService.listarEstoqueAgrupado();
    }

    @GetMapping("/estoque/vencendo")
    public List<EstoqueLote> listarLotesProximosVencimento() {
        return estoqueService.listarLotesProximosVencimento();
    }

    @PostMapping("/estoque/insumos/{insumoId}/lotes")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA', 'RECEPCIONISTA')")
    public EstoqueLote adicionarLote(@PathVariable Integer insumoId, @RequestBody EstoqueLote lote) {
        return estoqueService.adicionarLote(insumoId, lote);
    }

    @PutMapping("/estoque/lotes/{loteId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA', 'RECEPCIONISTA')")
    public EstoqueLote atualizarLote(@PathVariable Integer loteId, @RequestBody EstoqueLote lote) {
        return estoqueService.atualizarLote(loteId, lote);
    }

    @DeleteMapping("/estoque/lotes/{loteId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void excluirLote(@PathVariable Integer loteId) {
        estoqueService.excluirLote(loteId);
    }

    // --- Destinatários & Alertas ---
    @GetMapping("/destinatarios-alertas")
    @PreAuthorize("hasRole('ADMIN')")
    public List<DestinatarioAlerta> listarDestinatarios() {
        return estoqueService.listarDestinatarios();
    }

    @PostMapping("/destinatarios-alertas")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public DestinatarioAlerta adicionarDestinatario(@RequestBody DestinatarioAlerta d) {
        return estoqueService.adicionarDestinatario(d);
    }

    @DeleteMapping("/destinatarios-alertas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void removerDestinatario(@PathVariable Integer id) {
        estoqueService.removerDestinatario(id);
    }

    @GetMapping("/alertas-estoque")
    public List<AlertaEstoque> listarAlertas() {
        return estoqueService.listarAlertas();
    }

    @PostMapping("/alertas-estoque/verificar")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCIONISTA')")
    public Map<String, String> verificarAgora() {
        estoqueService.verificarEstoqueAgendado();
        return Map.of("message", "Verificação de estoque executada");
    }

    @PostMapping("/alertas-estoque/{id}/reenviar")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCIONISTA')")
    public AlertaEstoque reenviarAlerta(@PathVariable Integer id) {
        return estoqueService.reenviarAlerta(id);
    }
}
