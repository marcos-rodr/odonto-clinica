package br.uema.odonto.controller;

import br.uema.odonto.domain.entity.Agendamento;
import br.uema.odonto.dto.AgendamentoRequest;
import br.uema.odonto.service.AgendamentoService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/agendamentos")
@PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA', 'RECEPCIONISTA')")
public class AgendamentoController {

    private final AgendamentoService agendamentoService;

    public AgendamentoController(AgendamentoService agendamentoService) {
        this.agendamentoService = agendamentoService;
    }

    @GetMapping
    public List<Agendamento> listar(
            @RequestParam(required = false) Integer clinicaId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data) {
        return agendamentoService.listar(clinicaId, data);
    }

    @GetMapping("/{id}")
    public Agendamento buscarPorId(@PathVariable Integer id) {
        return agendamentoService.buscarPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Agendamento criar(@Valid @RequestBody AgendamentoRequest req) {
        return agendamentoService.criar(req);
    }

    @PutMapping("/{id}")
    public Agendamento atualizar(@PathVariable Integer id, @Valid @RequestBody AgendamentoRequest req) {
        return agendamentoService.atualizar(id, req);
    }

    @PatchMapping("/{id}/cancelar")
    public Agendamento cancelar(@PathVariable Integer id) {
        return agendamentoService.alterarStatus(id, Agendamento.StatusAgendamento.CANCELADO);
    }

    @PatchMapping("/{id}/realizar")
    public Agendamento realizar(@PathVariable Integer id) {
        return agendamentoService.alterarStatus(id, Agendamento.StatusAgendamento.REALIZADO);
    }
}
