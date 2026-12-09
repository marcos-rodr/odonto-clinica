package br.uema.odonto.controller;

import br.uema.odonto.dto.TratamentoRequest;
import br.uema.odonto.dto.TratamentoResponse;
import br.uema.odonto.service.TratamentoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tratamentos")
public class TratamentoController {

    private final TratamentoService tratamentoService;

    public TratamentoController(TratamentoService tratamentoService) {
        this.tratamentoService = tratamentoService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA', 'RECEPCIONISTA')")
    public List<TratamentoResponse> listar(@RequestParam(required = false) Integer pacienteId) {
        return tratamentoService.listar(pacienteId);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA', 'RECEPCIONISTA')")
    public TratamentoResponse buscarPorId(@PathVariable Integer id) {
        return tratamentoService.buscarPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA')")
    public TratamentoResponse criar(@Valid @RequestBody TratamentoRequest req) {
        return tratamentoService.criar(req);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA')")
    public TratamentoResponse atualizar(@PathVariable Integer id, @Valid @RequestBody TratamentoRequest req) {
        return tratamentoService.atualizar(id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void excluir(@PathVariable Integer id) {
        tratamentoService.excluir(id);
    }
}
