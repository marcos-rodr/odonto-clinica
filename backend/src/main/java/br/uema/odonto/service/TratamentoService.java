package br.uema.odonto.service;

import br.uema.odonto.domain.entity.*;
import br.uema.odonto.dto.TratamentoRequest;
import br.uema.odonto.dto.TratamentoResponse;
import br.uema.odonto.exception.BusinessException;
import br.uema.odonto.exception.ResourceNotFoundException;
import br.uema.odonto.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TratamentoService {

    private final TratamentoRepository tratamentoRepository;
    private final PacienteRepository pacienteRepository;
    private final ProcedimentoRepository procedimentoRepository;
    private final MedicamentoRepository medicamentoRepository;
    private final TratamentoProcedimentoRepository tpRepository;
    private final TratamentoMedicamentoRepository tmRepository;
    private final HistoricoService historicoService;

    public TratamentoService(
            TratamentoRepository tratamentoRepository,
            PacienteRepository pacienteRepository,
            ProcedimentoRepository procedimentoRepository,
            MedicamentoRepository medicamentoRepository,
            TratamentoProcedimentoRepository tpRepository,
            TratamentoMedicamentoRepository tmRepository,
            HistoricoService historicoService) {
        this.tratamentoRepository = tratamentoRepository;
        this.pacienteRepository = pacienteRepository;
        this.procedimentoRepository = procedimentoRepository;
        this.medicamentoRepository = medicamentoRepository;
        this.tpRepository = tpRepository;
        this.tmRepository = tmRepository;
        this.historicoService = historicoService;
    }

    public List<TratamentoResponse> listar(Integer pacienteId) {
        List<Tratamento> lista = (pacienteId != null)
                ? tratamentoRepository.findByPacienteIdOrderByDataInicioDesc(pacienteId)
                : tratamentoRepository.findAll();
        return lista.stream().map(this::toResponse).toList();
    }

    public TratamentoResponse buscarPorId(Integer id) {
        Tratamento t = tratamentoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tratamento não encontrado: " + id));
        return toResponse(t);
    }

    @Transactional
    public TratamentoResponse criar(TratamentoRequest req) {
        if (req.procedimentoIds() == null || req.procedimentoIds().isEmpty()) {
            throw new BusinessException("Um tratamento deve possuir pelo menos um procedimento associado");
        }
        Paciente paciente = pacienteRepository.findById(req.pacienteId())
                .orElseThrow(() -> new ResourceNotFoundException("Paciente não encontrado: " + req.pacienteId()));

        Tratamento t = new Tratamento();
        t.setPaciente(paciente);
        t.setDescricao(req.descricao());
        t.setDataInicio(req.dataInicio());
        t.setDataFim(req.dataFim());
        t.setStatus(req.status() != null && !req.status().isBlank() ? req.status() : "EM_ANDAMENTO");

        Tratamento salvo = tratamentoRepository.save(t);
        salvarAssociacoes(salvo, req);

        TratamentoResponse resp = toResponse(salvo);
        historicoService.registrar("tratamentos", salvo.getId(), Historico.TipoAcao.INSERT,
                "Criação de tratamento para paciente: " + paciente.getNome(), null, resp);
        return resp;
    }

    @Transactional
    public TratamentoResponse atualizar(Integer id, TratamentoRequest req) {
        if (req.procedimentoIds() == null || req.procedimentoIds().isEmpty()) {
            throw new BusinessException("Um tratamento deve possuir pelo menos um procedimento associado");
        }
        Tratamento existente = tratamentoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tratamento não encontrado: " + id));
        TratamentoResponse anterior = toResponse(existente);

        Paciente paciente = pacienteRepository.findById(req.pacienteId())
                .orElseThrow(() -> new ResourceNotFoundException("Paciente não encontrado: " + req.pacienteId()));

        existente.setPaciente(paciente);
        existente.setDescricao(req.descricao());
        existente.setDataInicio(req.dataInicio());
        existente.setDataFim(req.dataFim());
        if (req.status() != null && !req.status().isBlank()) {
            existente.setStatus(req.status());
        }

        Tratamento atualizado = tratamentoRepository.save(existente);
        tpRepository.deleteByTratamentoId(id);
        tmRepository.deleteByTratamentoId(id);
        tpRepository.flush();
        salvarAssociacoes(atualizado, req);

        TratamentoResponse resp = toResponse(atualizado);
        historicoService.registrar("tratamentos", id, Historico.TipoAcao.UPDATE,
                "Atualização de tratamento #" + id, anterior, resp);
        return resp;
    }

    @Transactional
    public void excluir(Integer id) {
        Tratamento existente = tratamentoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Tratamento não encontrado: " + id));
        TratamentoResponse anterior = toResponse(existente);
        tpRepository.deleteByTratamentoId(id);
        tmRepository.deleteByTratamentoId(id);
        tratamentoRepository.delete(existente);
        historicoService.registrar("tratamentos", id, Historico.TipoAcao.DELETE,
                "Exclusão de tratamento #" + id, anterior, null);
    }

    private void salvarAssociacoes(Tratamento tratamento, TratamentoRequest req) {
        for (Integer procId : req.procedimentoIds().stream().distinct().toList()) {
            Procedimento proc = procedimentoRepository.findById(procId)
                    .orElseThrow(() -> new ResourceNotFoundException("Procedimento não encontrado: " + procId));
            TratamentoProcedimento tp = new TratamentoProcedimento();
            tp.setTratamento(tratamento);
            tp.setProcedimento(proc);
            tpRepository.save(tp);
        }
        if (req.medicamentos() != null) {
            for (TratamentoRequest.MedicamentoItemRequest item : req.medicamentos()) {
                Medicamento med = medicamentoRepository.findById(item.medicamentoId())
                        .orElseThrow(() -> new ResourceNotFoundException("Medicamento não encontrado: " + item.medicamentoId()));
                TratamentoMedicamento tm = new TratamentoMedicamento();
                tm.setTratamento(tratamento);
                tm.setMedicamento(med);
                tm.setObservacao(item.observacao());
                tmRepository.save(tm);
            }
        }
    }

    public TratamentoResponse toResponse(Tratamento t) {
        List<Procedimento> procs = tpRepository.findByTratamentoId(t.getId())
                .stream().map(TratamentoProcedimento::getProcedimento).toList();
        List<TratamentoResponse.MedicamentoInfo> meds = tmRepository.findByTratamentoId(t.getId())
                .stream()
                .map(tm -> new TratamentoResponse.MedicamentoInfo(
                        tm.getMedicamento().getId(),
                        tm.getMedicamento().getNome(),
                        tm.getObservacao()))
                .toList();
        int totalPeriodos = procs.stream().mapToInt(Procedimento::getQuantidadePeriodos).sum();
        return new TratamentoResponse(
                t.getId(),
                t.getPaciente(),
                t.getDescricao(),
                t.getDataInicio(),
                t.getDataFim(),
                t.getStatus(),
                procs,
                meds,
                totalPeriodos,
                totalPeriodos * 30
        );
    }
}
