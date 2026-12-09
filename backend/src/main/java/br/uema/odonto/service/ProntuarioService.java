package br.uema.odonto.service;

import br.uema.odonto.domain.entity.*;
import br.uema.odonto.exception.BusinessException;
import br.uema.odonto.exception.ResourceNotFoundException;
import br.uema.odonto.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.List;
import java.util.UUID;

@Service
public class ProntuarioService {

    private final ProntuarioRepository prontuarioRepository;
    private final PacienteRepository pacienteRepository;
    private final RegistroClinicoRepository registroClinicoRepository;
    private final AnexoProntuarioRepository anexoProntuarioRepository;
    private final ProcedimentoRepository procedimentoRepository;
    private final TratamentoRepository tratamentoRepository;
    private final HistoricoService historicoService;
    private final Path uploadDir;

    public ProntuarioService(
            ProntuarioRepository prontuarioRepository,
            PacienteRepository pacienteRepository,
            RegistroClinicoRepository registroClinicoRepository,
            AnexoProntuarioRepository anexoProntuarioRepository,
            ProcedimentoRepository procedimentoRepository,
            TratamentoRepository tratamentoRepository,
            HistoricoService historicoService,
            @Value("${app.upload-dir}") String uploadDirStr) {
        this.prontuarioRepository = prontuarioRepository;
        this.pacienteRepository = pacienteRepository;
        this.registroClinicoRepository = registroClinicoRepository;
        this.anexoProntuarioRepository = anexoProntuarioRepository;
        this.procedimentoRepository = procedimentoRepository;
        this.tratamentoRepository = tratamentoRepository;
        this.historicoService = historicoService;
        this.uploadDir = Paths.get(uploadDirStr).toAbsolutePath().normalize();
    }

    @Transactional
    public Prontuario obterOuCriarPorPaciente(Integer pacienteId) {
        return prontuarioRepository.findByPacienteId(pacienteId)
                .orElseGet(() -> {
                    Paciente paciente = pacienteRepository.findById(pacienteId)
                            .orElseThrow(() -> new ResourceNotFoundException("Paciente não encontrado: " + pacienteId));
                    Prontuario novo = new Prontuario();
                    novo.setPaciente(paciente);
                    Prontuario salvo = prontuarioRepository.save(novo);
                    historicoService.registrar("prontuarios", salvo.getId(), Historico.TipoAcao.INSERT,
                            "Criação de prontuário para paciente: " + paciente.getNome(), null, salvo);
                    return salvo;
                });
    }

    public List<RegistroClinico> listarRegistros(Integer prontuarioId) {
        return registroClinicoRepository.findByProntuario_IdOrderByDataRegistroDesc(prontuarioId);
    }

    @Transactional
    public RegistroClinico adicionarRegistro(Integer prontuarioId, Integer procedimentoId,
                                             Integer tratamentoId, String descricao) {
        Prontuario prontuario = prontuarioRepository.findById(prontuarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Prontuário não encontrado: " + prontuarioId));

        RegistroClinico reg = new RegistroClinico();
        reg.setProntuario(prontuario);
        reg.setDescricao(descricao);

        if (procedimentoId != null) {
            Procedimento proc = procedimentoRepository.findById(procedimentoId)
                    .orElseThrow(() -> new ResourceNotFoundException("Procedimento não encontrado: " + procedimentoId));
            reg.setProcedimento(proc);
        }
        if (tratamentoId != null) {
            Tratamento trat = tratamentoRepository.findById(tratamentoId)
                    .orElseThrow(() -> new ResourceNotFoundException("Tratamento não encontrado: " + tratamentoId));
            reg.setTratamento(trat);
        }

        RegistroClinico salvo = registroClinicoRepository.save(reg);
        historicoService.registrar("registros_clinicos", salvo.getId(), Historico.TipoAcao.INSERT,
                "Novo registro clínico no prontuário #" + prontuarioId, null, salvo.getDescricao());
        return salvo;
    }

    public List<AnexoProntuario> listarAnexos(Integer prontuarioId) {
        return anexoProntuarioRepository.findByProntuario_IdOrderByDataUploadDesc(prontuarioId);
    }

    @Transactional
    public AnexoProntuario uploadAnexo(Integer prontuarioId, MultipartFile file) {
        Prontuario prontuario = prontuarioRepository.findById(prontuarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Prontuário não encontrado: " + prontuarioId));

        if (file.isEmpty()) {
            throw new BusinessException("Arquivo vazio não pode ser enviado");
        }

        try {
            Files.createDirectories(uploadDir);
            String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "arquivo";
            String safeName = UUID.randomUUID() + "_" + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path target = uploadDir.resolve(safeName);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            AnexoProntuario anexo = new AnexoProntuario();
            anexo.setProntuario(prontuario);
            anexo.setNomeArquivo(originalName);
            anexo.setCaminhoArquivo(target.toString());
            anexo.setTipoArquivo(file.getContentType());

            AnexoProntuario salvo = anexoProntuarioRepository.save(anexo);
            historicoService.registrar("anexos_prontuario", salvo.getId(), Historico.TipoAcao.INSERT,
                    "Anexo adicionado ao prontuário #" + prontuarioId + ": " + originalName, null, originalName);
            return salvo;
        } catch (IOException e) {
            throw new BusinessException("Falha ao armazenar arquivo: " + e.getMessage());
        }
    }

    public Resource carregarAnexo(Integer anexoId) {
        AnexoProntuario anexo = anexoProntuarioRepository.findById(anexoId)
                .orElseThrow(() -> new ResourceNotFoundException("Anexo não encontrado: " + anexoId));
        try {
            Path path = Paths.get(anexo.getCaminhoArquivo());
            Resource resource = new UrlResource(path.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            }
            throw new ResourceNotFoundException("Arquivo físico não encontrado");
        } catch (Exception e) {
            throw new ResourceNotFoundException("Erro ao carregar arquivo: " + e.getMessage());
        }
    }

    public AnexoProntuario buscarAnexo(Integer anexoId) {
        return anexoProntuarioRepository.findById(anexoId)
                .orElseThrow(() -> new ResourceNotFoundException("Anexo não encontrado: " + anexoId));
    }

    @Transactional
    public void excluirAnexo(Integer anexoId) {
        AnexoProntuario anexo = buscarAnexo(anexoId);
        try {
            Files.deleteIfExists(Paths.get(anexo.getCaminhoArquivo()));
        } catch (IOException ignored) {}
        anexoProntuarioRepository.delete(anexo);
        historicoService.registrar("anexos_prontuario", anexoId, Historico.TipoAcao.DELETE,
                "Exclusão de anexo: " + anexo.getNomeArquivo(), anexo.getNomeArquivo(), null);
    }
}
