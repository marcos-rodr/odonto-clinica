package br.uema.odonto.service;

import br.uema.odonto.domain.entity.Historico;
import br.uema.odonto.domain.entity.Paciente;
import br.uema.odonto.domain.entity.Prontuario;
import br.uema.odonto.exception.BusinessException;
import br.uema.odonto.exception.ResourceNotFoundException;
import br.uema.odonto.repository.PacienteRepository;
import br.uema.odonto.repository.ProntuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PacienteService {

    private final PacienteRepository pacienteRepository;
    private final ProntuarioRepository prontuarioRepository;
    private final HistoricoService historicoService;

    public PacienteService(PacienteRepository pacienteRepository,
                           ProntuarioRepository prontuarioRepository,
                           HistoricoService historicoService) {
        this.pacienteRepository = pacienteRepository;
        this.prontuarioRepository = prontuarioRepository;
        this.historicoService = historicoService;
    }

    public List<Paciente> listar(String busca) {
        if (busca != null && !busca.isBlank()) {
            return pacienteRepository.buscarPorNomeOuCpf(busca.trim());
        }
        return pacienteRepository.findAll();
    }

    public Paciente buscarPorId(Integer id) {
        return pacienteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Paciente não encontrado: " + id));
    }

    @Transactional
    public Paciente criar(Paciente paciente) {
        if (pacienteRepository.existsByCpf(paciente.getCpf())) {
            throw new BusinessException("Já existe um paciente cadastrado com o CPF: " + paciente.getCpf());
        }
        Paciente salvo = pacienteRepository.save(paciente);

        // Cria automaticamente o prontuário vinculado ao paciente (RF-07 / RF-08)
        Prontuario prontuario = new Prontuario();
        prontuario.setPaciente(salvo);
        Prontuario prontuarioSalvo = prontuarioRepository.save(prontuario);

        historicoService.registrar("pacientes", salvo.getId(), Historico.TipoAcao.INSERT,
                "Cadastro de paciente: " + salvo.getNome(), null, salvo);
        historicoService.registrar("prontuarios", prontuarioSalvo.getId(), Historico.TipoAcao.INSERT,
                "Criação automática de prontuário para paciente: " + salvo.getNome(), null, prontuarioSalvo);
        return salvo;
    }

    @Transactional
    public Paciente atualizar(Integer id, Paciente dados) {
        Paciente existente = buscarPorId(id);
        if (pacienteRepository.existsByCpfAndIdNot(dados.getCpf(), id)) {
            throw new BusinessException("Já existe outro paciente cadastrado com o CPF: " + dados.getCpf());
        }
        Paciente anterior = copiar(existente);

        existente.setNome(dados.getNome());
        existente.setCpf(dados.getCpf());
        existente.setDataNascimento(dados.getDataNascimento());
        existente.setGenero(dados.getGenero());
        existente.setEmail(dados.getEmail());
        existente.setCelular(dados.getCelular());
        existente.setEndereco(dados.getEndereco());
        existente.setConvenio(dados.getConvenio());
        existente.setCondicoesEspecificas(dados.getCondicoesEspecificas());

        Paciente atualizado = pacienteRepository.save(existente);
        historicoService.registrar("pacientes", atualizado.getId(), Historico.TipoAcao.UPDATE,
                "Atualização de paciente: " + atualizado.getNome(), anterior, atualizado);
        return atualizado;
    }

    @Transactional
    public void excluir(Integer id) {
        Paciente existente = buscarPorId(id);
        pacienteRepository.delete(existente);
        historicoService.registrar("pacientes", id, Historico.TipoAcao.DELETE,
                "Exclusão de paciente: " + existente.getNome(), existente, null);
    }

    private Paciente copiar(Paciente p) {
        Paciente c = new Paciente();
        c.setId(p.getId());
        c.setNome(p.getNome());
        c.setCpf(p.getCpf());
        c.setDataNascimento(p.getDataNascimento());
        c.setGenero(p.getGenero());
        c.setEmail(p.getEmail());
        c.setCelular(p.getCelular());
        c.setEndereco(p.getEndereco());
        c.setConvenio(p.getConvenio());
        c.setCondicoesEspecificas(p.getCondicoesEspecificas());
        return c;
    }
}
