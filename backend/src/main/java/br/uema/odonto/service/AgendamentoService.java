package br.uema.odonto.service;

import br.uema.odonto.domain.entity.*;
import br.uema.odonto.dto.AgendamentoRequest;
import br.uema.odonto.exception.BusinessException;
import br.uema.odonto.exception.ResourceNotFoundException;
import br.uema.odonto.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
public class AgendamentoService {

    private final AgendamentoRepository agendamentoRepository;
    private final PacienteRepository pacienteRepository;
    private final ClinicaRepository clinicaRepository;
    private final DentistaRepository dentistaRepository;
    private final TratamentoRepository tratamentoRepository;
    private final TratamentoProcedimentoRepository tpRepository;
    private final HistoricoService historicoService;

    public AgendamentoService(
            AgendamentoRepository agendamentoRepository,
            PacienteRepository pacienteRepository,
            ClinicaRepository clinicaRepository,
            DentistaRepository dentistaRepository,
            TratamentoRepository tratamentoRepository,
            TratamentoProcedimentoRepository tpRepository,
            HistoricoService historicoService) {
        this.agendamentoRepository = agendamentoRepository;
        this.pacienteRepository = pacienteRepository;
        this.clinicaRepository = clinicaRepository;
        this.dentistaRepository = dentistaRepository;
        this.tratamentoRepository = tratamentoRepository;
        this.tpRepository = tpRepository;
        this.historicoService = historicoService;
    }

    public List<Agendamento> listar(Integer clinicaId, LocalDate data) {
        LocalDateTime inicio = (data != null) ? data.atStartOfDay() : null;
        LocalDateTime fim = (data != null) ? data.atTime(LocalTime.MAX) : null;
        return agendamentoRepository.buscarPorFiltro(clinicaId, inicio, fim);
    }

    public Agendamento buscarPorId(Integer id) {
        return agendamentoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Agendamento não encontrado: " + id));
    }

    @Transactional
    public Agendamento criar(AgendamentoRequest req) {
        Agendamento agendamento = new Agendamento();
        preencherEValidar(agendamento, req, null);
        Agendamento salvo = agendamentoRepository.save(agendamento);
        historicoService.registrar("agendamentos", salvo.getId(), Historico.TipoAcao.INSERT,
                "Novo agendamento para " + salvo.getPaciente().getNome() + " em " + salvo.getDataHoraInicio(),
                null, salvo);
        return salvo;
    }

    @Transactional
    public Agendamento atualizar(Integer id, AgendamentoRequest req) {
        Agendamento existente = buscarPorId(id);
        Agendamento anterior = copiarResumo(existente);
        preencherEValidar(existente, req, id);
        Agendamento atualizado = agendamentoRepository.save(existente);
        historicoService.registrar("agendamentos", id, Historico.TipoAcao.UPDATE,
                "Atualização de agendamento #" + id, anterior, atualizado);
        return atualizado;
    }

    @Transactional
    public Agendamento alterarStatus(Integer id, Agendamento.StatusAgendamento novoStatus) {
        Agendamento existente = buscarPorId(id);
        Agendamento.StatusAgendamento statusAnterior = existente.getStatus();
        existente.setStatus(novoStatus);
        Agendamento salvo = agendamentoRepository.save(existente);
        historicoService.registrar("agendamentos", id, Historico.TipoAcao.UPDATE,
                "Alteração de status do agendamento #" + id + " de " + statusAnterior + " para " + novoStatus,
                statusAnterior, novoStatus);
        return salvo;
    }

    private void preencherEValidar(Agendamento agendamento, AgendamentoRequest req, Integer ignoreId) {
        Paciente paciente = pacienteRepository.findById(req.pacienteId())
                .orElseThrow(() -> new ResourceNotFoundException("Paciente não encontrado: " + req.pacienteId()));
        Clinica clinica = clinicaRepository.findById(req.clinicaId())
                .orElseThrow(() -> new ResourceNotFoundException("Clínica não encontrada: " + req.clinicaId()));
        Dentista dentista = dentistaRepository.findById(req.dentistaId())
                .orElseThrow(() -> new ResourceNotFoundException("Dentista não encontrado: " + req.dentistaId()));
        Tratamento tratamento = tratamentoRepository.findById(req.tratamentoId())
                .orElseThrow(() -> new ResourceNotFoundException("Tratamento não encontrado: " + req.tratamentoId()));

        int totalPeriodos = tpRepository.findByTratamentoId(tratamento.getId())
                .stream()
                .mapToInt(tp -> tp.getProcedimento().getQuantidadePeriodos())
                .sum();

        if (totalPeriodos <= 0) {
            throw new BusinessException("O tratamento precisa possuir procedimentos cadastrados");
        }

        LocalDateTime inicio = req.dataHoraInicio();
        LocalDateTime fim = inicio.plusMinutes(totalPeriodos * 30L);

        // Validar horário de funcionamento da clínica (RN-10 / RF-46)
        LocalTime abertura = clinica.getHorarioAbertura() != null ? clinica.getHorarioAbertura() : LocalTime.of(7, 0);
        LocalTime fechamento = clinica.getHorarioFechamento() != null ? clinica.getHorarioFechamento() : LocalTime.of(20, 0);

        if (!inicio.toLocalDate().equals(fim.toLocalDate())
                || inicio.toLocalTime().isBefore(abertura)
                || fim.toLocalTime().isAfter(fechamento)) {
            throw new BusinessException("Agendamento fora do horário de funcionamento da clínica (" + abertura + " às " + fechamento + ")");
        }

        // Validar conflito de horário na mesma clínica (RN-11 / RF-50)
        if (!Boolean.TRUE.equals(req.permitirConflitoRecursoDiferente())) {
            long conflitos = agendamentoRepository.countConflitos(clinica.getId(), inicio, fim, ignoreId);
            if (conflitos > 0) {
                throw new BusinessException("Já existe um agendamento neste horário na clínica selecionada");
            }
        }

        agendamento.setPaciente(paciente);
        agendamento.setClinica(clinica);
        agendamento.setDentista(dentista);
        agendamento.setTratamento(tratamento);
        agendamento.setDataHoraInicio(inicio);
        agendamento.setDataHoraFim(fim);
    }

    private Agendamento copiarResumo(Agendamento a) {
        Agendamento c = new Agendamento();
        c.setId(a.getId());
        c.setDataHoraInicio(a.getDataHoraInicio());
        c.setDataHoraFim(a.getDataHoraFim());
        c.setStatus(a.getStatus());
        return c;
    }
}
