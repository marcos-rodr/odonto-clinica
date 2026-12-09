package br.uema.odonto.controller;

import br.uema.odonto.domain.entity.*;
import br.uema.odonto.exception.BusinessException;
import br.uema.odonto.exception.ResourceNotFoundException;
import br.uema.odonto.repository.*;
import br.uema.odonto.service.HistoricoService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CadastroBasicoController {

    private final EspecialidadeRepository especialidadeRepo;
    private final DentistaRepository dentistaRepo;
    private final ClinicaRepository clinicaRepo;
    private final ProcedimentoRepository procedimentoRepo;
    private final MedicamentoRepository medicamentoRepo;
    private final HistoricoService historicoService;

    public CadastroBasicoController(
            EspecialidadeRepository especialidadeRepo,
            DentistaRepository dentistaRepo,
            ClinicaRepository clinicaRepo,
            ProcedimentoRepository procedimentoRepo,
            MedicamentoRepository medicamentoRepo,
            HistoricoService historicoService) {
        this.especialidadeRepo = especialidadeRepo;
        this.dentistaRepo = dentistaRepo;
        this.clinicaRepo = clinicaRepo;
        this.procedimentoRepo = procedimentoRepo;
        this.medicamentoRepo = medicamentoRepo;
        this.historicoService = historicoService;
    }

    // --- Especialidades ---
    @GetMapping("/especialidades")
    public List<Especialidade> listarEspecialidades() {
        return especialidadeRepo.findAll();
    }

    @PostMapping("/especialidades")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public Especialidade criarEspecialidade(@RequestBody Especialidade esp) {
        if (especialidadeRepo.existsByNomeIgnoreCase(esp.getNome())) {
            throw new BusinessException("Especialidade já cadastrada: " + esp.getNome());
        }
        return especialidadeRepo.save(esp);
    }

    @PutMapping("/especialidades/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Especialidade atualizarEspecialidade(@PathVariable Integer id, @RequestBody Especialidade esp) {
        Especialidade existente = especialidadeRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Especialidade não encontrada: " + id));
        existente.setNome(esp.getNome());
        return especialidadeRepo.save(existente);
    }

    @DeleteMapping("/especialidades/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void excluirEspecialidade(@PathVariable Integer id) {
        especialidadeRepo.deleteById(id);
    }

    // --- Dentistas ---
    @GetMapping("/dentistas")
    public List<Dentista> listarDentistas() {
        return dentistaRepo.findAll();
    }

    @PostMapping("/dentistas")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCIONISTA')")
    public Dentista criarDentista(@RequestBody Map<String, Object> body) {
        String cro = (String) body.get("cro");
        String cpf = (String) body.get("cpf");
        if (dentistaRepo.existsByCro(cro)) throw new BusinessException("CRO já cadastrado: " + cro);
        if (dentistaRepo.existsByCpf(cpf)) throw new BusinessException("CPF já cadastrado para outro dentista: " + cpf);

        Integer espId = ((Number) body.get("especialidadeId")).intValue();
        Especialidade esp = especialidadeRepo.findById(espId)
                .orElseThrow(() -> new ResourceNotFoundException("Especialidade não encontrada: " + espId));

        Dentista d = new Dentista();
        d.setNome((String) body.get("nome"));
        d.setCro(cro);
        d.setCpf(cpf);
        d.setTelefone((String) body.get("telefone"));
        d.setEndereco((String) body.get("endereco"));
        d.setEspecialidade(esp);

        Dentista salvo = dentistaRepo.save(d);
        historicoService.registrar("dentistas", salvo.getId(), Historico.TipoAcao.INSERT,
                "Cadastro de dentista: " + salvo.getNome(), null, salvo);
        return salvo;
    }

    @PutMapping("/dentistas/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPCIONISTA')")
    public Dentista atualizarDentista(@PathVariable Integer id, @RequestBody Map<String, Object> body) {
        Dentista existente = dentistaRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Dentista não encontrado: " + id));
        String cro = (String) body.get("cro");
        String cpf = (String) body.get("cpf");
        if (dentistaRepo.existsByCroAndIdNot(cro, id)) throw new BusinessException("CRO já cadastrado: " + cro);
        if (dentistaRepo.existsByCpfAndIdNot(cpf, id)) throw new BusinessException("CPF já cadastrado: " + cpf);

        Integer espId = ((Number) body.get("especialidadeId")).intValue();
        Especialidade esp = especialidadeRepo.findById(espId)
                .orElseThrow(() -> new ResourceNotFoundException("Especialidade não encontrada: " + espId));

        existente.setNome((String) body.get("nome"));
        existente.setCro(cro);
        existente.setCpf(cpf);
        existente.setTelefone((String) body.get("telefone"));
        existente.setEndereco((String) body.get("endereco"));
        existente.setEspecialidade(esp);

        Dentista salvo = dentistaRepo.save(existente);
        historicoService.registrar("dentistas", id, Historico.TipoAcao.UPDATE,
                "Atualização de dentista: " + salvo.getNome(), null, salvo);
        return salvo;
    }

    @DeleteMapping("/dentistas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void excluirDentista(@PathVariable Integer id) {
        dentistaRepo.deleteById(id);
        historicoService.registrar("dentistas", id, Historico.TipoAcao.DELETE,
                "Exclusão de dentista #" + id, null, null);
    }

    // --- Clínicas ---
    @GetMapping("/clinicas")
    public List<Clinica> listarClinicas() {
        return clinicaRepo.findAll();
    }

    @PostMapping("/clinicas")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public Clinica criarClinica(@RequestBody Clinica clinica) {
        return clinicaRepo.save(clinica);
    }

    @PutMapping("/clinicas/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Clinica atualizarClinica(@PathVariable Integer id, @RequestBody Clinica dados) {
        Clinica existente = clinicaRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Clínica não encontrada: " + id));
        existente.setNome(dados.getNome());
        existente.setEndereco(dados.getEndereco());
        if (dados.getHorarioAbertura() != null) existente.setHorarioAbertura(dados.getHorarioAbertura());
        if (dados.getHorarioFechamento() != null) existente.setHorarioFechamento(dados.getHorarioFechamento());
        return clinicaRepo.save(existente);
    }

    @DeleteMapping("/clinicas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void excluirClinica(@PathVariable Integer id) {
        clinicaRepo.deleteById(id);
    }

    // --- Procedimentos ---
    @GetMapping("/procedimentos")
    public List<Procedimento> listarProcedimentos() {
        return procedimentoRepo.findAll();
    }

    @PostMapping("/procedimentos")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA')")
    public Procedimento criarProcedimento(@RequestBody Procedimento proc) {
        if (proc.getQuantidadePeriodos() == null || proc.getQuantidadePeriodos() <= 0) {
            throw new BusinessException("Quantidade de períodos deve ser maior que zero");
        }
        Procedimento salvo = procedimentoRepo.save(proc);
        historicoService.registrar("procedimentos", salvo.getId(), Historico.TipoAcao.INSERT,
                "Cadastro de procedimento: " + salvo.getNome(), null, salvo);
        return salvo;
    }

    @PutMapping("/procedimentos/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA')")
    public Procedimento atualizarProcedimento(@PathVariable Integer id, @RequestBody Procedimento proc) {
        Procedimento existente = procedimentoRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Procedimento não encontrado: " + id));
        if (proc.getQuantidadePeriodos() == null || proc.getQuantidadePeriodos() <= 0) {
            throw new BusinessException("Quantidade de períodos deve ser maior que zero");
        }
        existente.setNome(proc.getNome());
        existente.setQuantidadePeriodos(proc.getQuantidadePeriodos());
        Procedimento salvo = procedimentoRepo.save(existente);
        historicoService.registrar("procedimentos", id, Historico.TipoAcao.UPDATE,
                "Atualização de procedimento: " + salvo.getNome(), null, salvo);
        return salvo;
    }

    @DeleteMapping("/procedimentos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void excluirProcedimento(@PathVariable Integer id) {
        procedimentoRepo.deleteById(id);
        historicoService.registrar("procedimentos", id, Historico.TipoAcao.DELETE,
                "Exclusão de procedimento #" + id, null, null);
    }

    // --- Medicamentos (Independente de insumos) ---
    @GetMapping("/medicamentos")
    public List<Medicamento> listarMedicamentos() {
        return medicamentoRepo.findAll();
    }

    @PostMapping("/medicamentos")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA')")
    public Medicamento criarMedicamento(@RequestBody Medicamento med) {
        return medicamentoRepo.save(med);
    }

    @PutMapping("/medicamentos/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'DENTISTA')")
    public Medicamento atualizarMedicamento(@PathVariable Integer id, @RequestBody Medicamento med) {
        Medicamento existente = medicamentoRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medicamento não encontrado: " + id));
        existente.setNome(med.getNome());
        return medicamentoRepo.save(existente);
    }

    @DeleteMapping("/medicamentos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void excluirMedicamento(@PathVariable Integer id) {
        medicamentoRepo.deleteById(id);
    }
}
