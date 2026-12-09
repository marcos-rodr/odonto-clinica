package br.uema.odonto.service;

import br.uema.odonto.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class BackupService {

    private static final Logger log = LoggerFactory.getLogger(BackupService.class);

    private final PacienteRepository pacienteRepo;
    private final DentistaRepository dentistaRepo;
    private final ClinicaRepository clinicaRepo;
    private final EspecialidadeRepository especialidadeRepo;
    private final ProcedimentoRepository procedimentoRepo;
    private final MedicamentoRepository medicamentoRepo;
    private final TratamentoRepository tratamentoRepo;
    private final AgendamentoRepository agendamentoRepo;
    private final InsumoRepository insumoRepo;
    private final EstoqueLoteRepository loteRepo;
    private final Path backupDir;
    private final ObjectMapper mapper;

    public BackupService(
            PacienteRepository pacienteRepo,
            DentistaRepository dentistaRepo,
            ClinicaRepository clinicaRepo,
            EspecialidadeRepository especialidadeRepo,
            ProcedimentoRepository procedimentoRepo,
            MedicamentoRepository medicamentoRepo,
            TratamentoRepository tratamentoRepo,
            AgendamentoRepository agendamentoRepo,
            InsumoRepository insumoRepo,
            EstoqueLoteRepository loteRepo,
            @Value("${app.backup-dir:./backups}") String backupDirStr) {
        this.pacienteRepo = pacienteRepo;
        this.dentistaRepo = dentistaRepo;
        this.clinicaRepo = clinicaRepo;
        this.especialidadeRepo = especialidadeRepo;
        this.procedimentoRepo = procedimentoRepo;
        this.medicamentoRepo = medicamentoRepo;
        this.tratamentoRepo = tratamentoRepo;
        this.agendamentoRepo = agendamentoRepo;
        this.insumoRepo = insumoRepo;
        this.loteRepo = loteRepo;
        this.backupDir = Paths.get(backupDirStr).toAbsolutePath().normalize();
        this.mapper = new ObjectMapper();
        this.mapper.registerModule(new JavaTimeModule());
        this.mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        this.mapper.enable(SerializationFeature.INDENT_OUTPUT);
    }

    @Scheduled(cron = "0 0 2 * * *")
    public void backupDiario() {
        try {
            gerarBackup();
        } catch (Exception e) {
            log.error("Erro ao gerar backup diário", e);
        }
    }

    public String gerarBackup() throws IOException {
        Files.createDirectories(backupDir);
        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("geradoEm", LocalDateTime.now());
        snapshot.put("clinicas", clinicaRepo.findAll());
        snapshot.put("especialidades", especialidadeRepo.findAll());
        snapshot.put("dentistas", dentistaRepo.findAll());
        snapshot.put("pacientes", pacienteRepo.findAll());
        snapshot.put("procedimentos", procedimentoRepo.findAll());
        snapshot.put("medicamentos", medicamentoRepo.findAll());
        snapshot.put("tratamentos", tratamentoRepo.findAll());
        snapshot.put("agendamentos", agendamentoRepo.findAll());
        snapshot.put("insumos", insumoRepo.findAll());
        snapshot.put("estoque_lotes", loteRepo.findAll());

        String filename = "backup_" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss")) + ".json";
        Path target = backupDir.resolve(filename);
        mapper.writeValue(target.toFile(), snapshot);
        log.info("Backup gerado com sucesso: {}", target);
        return target.toString();
    }
}
