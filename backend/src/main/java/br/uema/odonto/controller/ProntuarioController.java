package br.uema.odonto.controller;

import br.uema.odonto.domain.entity.AnexoProntuario;
import br.uema.odonto.domain.entity.Prontuario;
import br.uema.odonto.domain.entity.RegistroClinico;
import br.uema.odonto.service.ProntuarioService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/prontuarios")
@PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA')")
public class ProntuarioController {

    private final ProntuarioService prontuarioService;

    public ProntuarioController(ProntuarioService prontuarioService) {
        this.prontuarioService = prontuarioService;
    }

    @GetMapping("/paciente/{pacienteId}")
    public Prontuario obterPorPaciente(@PathVariable Integer pacienteId) {
        return prontuarioService.obterOuCriarPorPaciente(pacienteId);
    }

    @GetMapping("/{prontuarioId}/registros")
    public List<RegistroClinico> listarRegistros(@PathVariable Integer prontuarioId) {
        return prontuarioService.listarRegistros(prontuarioId);
    }

    @PostMapping("/{prontuarioId}/registros")
    @ResponseStatus(HttpStatus.CREATED)
    public RegistroClinico adicionarRegistro(@PathVariable Integer prontuarioId,
                                             @RequestBody Map<String, Object> body) {
        Integer procedimentoId = body.get("procedimentoId") != null ? ((Number) body.get("procedimentoId")).intValue() : null;
        Integer tratamentoId = body.get("tratamentoId") != null ? ((Number) body.get("tratamentoId")).intValue() : null;
        String descricao = (String) body.get("descricao");
        return prontuarioService.adicionarRegistro(prontuarioId, procedimentoId, tratamentoId, descricao);
    }

    @GetMapping("/{prontuarioId}/anexos")
    public List<AnexoProntuario> listarAnexos(@PathVariable Integer prontuarioId) {
        return prontuarioService.listarAnexos(prontuarioId);
    }

    @PostMapping(value = "/{prontuarioId}/anexos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public AnexoProntuario uploadAnexo(@PathVariable Integer prontuarioId,
                                       @RequestParam("file") MultipartFile file) {
        return prontuarioService.uploadAnexo(prontuarioId, file);
    }

    @GetMapping("/anexos/{anexoId}/download")
    public ResponseEntity<Resource> downloadAnexo(@PathVariable Integer anexoId) {
        AnexoProntuario meta = prontuarioService.buscarAnexo(anexoId);
        Resource resource = prontuarioService.carregarAnexo(anexoId);
        String contentType = meta.getTipoArquivo() != null ? meta.getTipoArquivo() : "application/octet-stream";
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + meta.getNomeArquivo() + "\"")
                .body(resource);
    }

    @DeleteMapping("/anexos/{anexoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirAnexo(@PathVariable Integer anexoId) {
        prontuarioService.excluirAnexo(anexoId);
    }
}
