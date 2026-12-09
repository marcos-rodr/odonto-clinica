package br.uema.odonto.config;

import br.uema.odonto.domain.entity.*;
import br.uema.odonto.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

@Component
public class DataInitializer implements CommandLineRunner {

    private final PerfilRepository perfilRepo;
    private final UsuarioRepository usuarioRepo;
    private final EspecialidadeRepository especialidadeRepo;
    private final ClinicaRepository clinicaRepo;
    private final DentistaRepository dentistaRepo;
    private final ProcedimentoRepository procedimentoRepo;
    private final MedicamentoRepository medicamentoRepo;
    private final InsumoRepository insumoRepo;
    private final EstoqueLoteRepository loteRepo;
    private final DestinatarioAlertaRepository destinatarioRepo;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            PerfilRepository perfilRepo,
            UsuarioRepository usuarioRepo,
            EspecialidadeRepository especialidadeRepo,
            ClinicaRepository clinicaRepo,
            DentistaRepository dentistaRepo,
            ProcedimentoRepository procedimentoRepo,
            MedicamentoRepository medicamentoRepo,
            InsumoRepository insumoRepo,
            EstoqueLoteRepository loteRepo,
            DestinatarioAlertaRepository destinatarioRepo,
            PasswordEncoder passwordEncoder) {
        this.perfilRepo = perfilRepo;
        this.usuarioRepo = usuarioRepo;
        this.especialidadeRepo = especialidadeRepo;
        this.clinicaRepo = clinicaRepo;
        this.dentistaRepo = dentistaRepo;
        this.procedimentoRepo = procedimentoRepo;
        this.medicamentoRepo = medicamentoRepo;
        this.insumoRepo = insumoRepo;
        this.loteRepo = loteRepo;
        this.destinatarioRepo = destinatarioRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        Perfil adminPerfil = perfilRepo.findByNome("ADMIN").orElseGet(() -> perfilRepo.save(new Perfil("ADMIN")));
        Perfil dentistaPerfil = perfilRepo.findByNome("DENTISTA").orElseGet(() -> perfilRepo.save(new Perfil("DENTISTA")));
        Perfil recepPerfil = perfilRepo.findByNome("RECEPCIONISTA").orElseGet(() -> perfilRepo.save(new Perfil("RECEPCIONISTA")));

        if (usuarioRepo.count() == 0) {
            createUser("Administrador Sistema", "admin@clinica.com", "123456", adminPerfil);
            createUser("Dra. Mariana Silva", "mariana@clinica.com", "123456", dentistaPerfil);
            createUser("Carlos Recepção", "recepcao@clinica.com", "123456", recepPerfil);
        }

        if (especialidadeRepo.count() == 0) {
            Especialidade endo = especialidadeRepo.save(new Especialidade("Endodontia"));
            Especialidade impl = especialidadeRepo.save(new Especialidade("Implantodontia"));
            especialidadeRepo.save(new Especialidade("Ortodontia"));
            especialidadeRepo.save(new Especialidade("Dentística"));

            if (dentistaRepo.count() == 0) {
                Dentista d1 = new Dentista();
                d1.setNome("Dra. Mariana Silva");
                d1.setCro("CRO-MA-1234");
                d1.setCpf("111.111.111-11");
                d1.setTelefone("(98) 99999-1111");
                d1.setEndereco("Rua das Flores, 10");
                d1.setEspecialidade(endo);
                dentistaRepo.save(d1);

                Dentista d2 = new Dentista();
                d2.setNome("Dr. Roberto Souza");
                d2.setCro("CRO-MA-5678");
                d2.setCpf("222.222.222-22");
                d2.setTelefone("(98) 99999-2222");
                d2.setEndereco("Av. Holandeses, 200");
                d2.setEspecialidade(impl);
                dentistaRepo.save(d2);
            }
        }

        if (clinicaRepo.count() == 0) {
            Clinica c1 = new Clinica();
            c1.setNome("Clínica Odonto Central");
            c1.setEndereco("Av. Colares Moreira, 100 - São Luís/MA");
            c1.setHorarioAbertura(LocalTime.of(7, 0));
            c1.setHorarioFechamento(LocalTime.of(20, 0));
            clinicaRepo.save(c1);

            Clinica c2 = new Clinica();
            c2.setNome("Clínica Odonto Renascença");
            c2.setEndereco("Rua das Flores, 250 - São Luís/MA");
            c2.setHorarioAbertura(LocalTime.of(7, 0));
            c2.setHorarioFechamento(LocalTime.of(20, 0));
            clinicaRepo.save(c2);
        }

        if (procedimentoRepo.count() == 0) {
            createProc("Limpeza e Profilaxia", 1);
            createProc("Clareamento Dental", 2);
            createProc("Tratamento de Canal", 3);
            createProc("Implante Dentário", 4);
        }

        if (medicamentoRepo.count() == 0) {
            createMed("Amoxicilina 500mg");
            createMed("Ibuprofeno 600mg");
            createMed("Dipirona 500mg");
        }

        if (insumoRepo.count() == 0) {
            Insumo i1 = createInsumo("Resina Composta A2", "g", new BigDecimal("10.000"));
            Insumo i2 = createInsumo("Anestésico Lidocaína 2%", "caixa", new BigDecimal("5.000"));
            Insumo i3 = createInsumo("Luvas de Procedimento M", "caixa", new BigDecimal("8.000"));

            createLote(i1, new BigDecimal("25.500"), LocalDate.now().plusMonths(6), 20);
            createLote(i2, new BigDecimal("3.000"), LocalDate.now().plusDays(15), 20); // Baixo estoque e próximo vencimento
            createLote(i3, new BigDecimal("12.000"), LocalDate.now().plusMonths(12), 20);
        }

        if (destinatarioRepo.count() == 0) {
            DestinatarioAlerta dest = new DestinatarioAlerta();
            dest.setEmail("estoque@clinica.com");
            dest.setAtivo(true);
            destinatarioRepo.save(dest);
        }
    }

    private void createUser(String nome, String email, String rawPass, Perfil perfil) {
        Usuario u = new Usuario();
        u.setNome(nome);
        u.setEmail(email);
        u.setSenha(passwordEncoder.encode(rawPass));
        u.setPerfil(perfil);
        u.setAtivo(true);
        usuarioRepo.save(u);
    }

    private void createProc(String nome, int periodos) {
        Procedimento p = new Procedimento();
        p.setNome(nome);
        p.setQuantidadePeriodos(periodos);
        procedimentoRepo.save(p);
    }

    private void createMed(String nome) {
        Medicamento m = new Medicamento();
        m.setNome(nome);
        medicamentoRepo.save(m);
    }

    private Insumo createInsumo(String nome, String unidade, BigDecimal min) {
        Insumo i = new Insumo();
        i.setNome(nome);
        i.setUnidadeMedida(unidade);
        i.setQuantidadeMinima(min);
        return insumoRepo.save(i);
    }

    private void createLote(Insumo insumo, BigDecimal qtd, LocalDate validade, int prazo) {
        EstoqueLote l = new EstoqueLote();
        l.setInsumo(insumo);
        l.setQuantidadeDisponivel(qtd);
        l.setDataValidade(validade);
        l.setPrazoAvisoDias(prazo);
        loteRepo.save(l);
    }
}
