package br.uema.odonto;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class OdontoIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String adminToken;
    private String recepToken;

    @BeforeEach
    void setupTokens() throws Exception {
        adminToken = login("admin@clinica.com", "123456");
        recepToken = login("recepcao@clinica.com", "123456");
    }

    private String login(String email, String senha) throws Exception {
        String body = String.format("{\"email\":\"%s\",\"senha\":\"%s\"}", email, senha);
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode node = objectMapper.readTree(res.getResponse().getContentAsString());
        return node.get("token").asText();
    }

    @Test
    void deveImpedirAcessoNaoAutenticado() throws Exception {
        mockMvc.perform(get("/api/pacientes"))
                .andExpect(status().isForbidden());
    }

    @Test
    void deveRestringirHistoricoParaRecepcionista() throws Exception {
        mockMvc.perform(get("/api/historico")
                        .header("Authorization", "Bearer " + recepToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/historico")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    void deveCadastrarPacienteCriarProntuarioEImpedirCpfDuplicado() throws Exception {
        String pacienteJson = """
                {
                  "nome": "João da Silva",
                  "cpf": "999.888.777-66",
                  "dataNascimento": "1990-05-15",
                  "genero": "Masculino",
                  "email": "joao@email.com",
                  "celular": "(98) 99999-0000",
                  "convenio": "Unimed",
                  "condicoesEspecificas": "Alergia a penicilina"
                }
                """;

        MvcResult res = mockMvc.perform(post("/api/pacientes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(pacienteJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andReturn();

        int pacienteId = objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asInt();

        // Verifica prontuário criado automaticamente
        mockMvc.perform(get("/api/prontuarios/paciente/" + pacienteId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paciente.id").value(pacienteId));

        // Verifica bloqueio de CPF duplicado (RN-01 / RF-06)
        mockMvc.perform(post("/api/pacientes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(pacienteJson))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("CPF")));
    }

    @Test
    void deveCalcularDuracaoAgendamentoEValidarConflitoEHorario() throws Exception {
        // 1. Cria paciente
        String pacJson = """
                {"nome":"Maria Teste","cpf":"555.444.333-22","dataNascimento":"1995-03-10"}
                """;
        MvcResult pacRes = mockMvc.perform(post("/api/pacientes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(pacJson))
                .andExpect(status().isCreated())
                .andReturn();
        int pacId = objectMapper.readTree(pacRes.getResponse().getContentAsString()).get("id").asInt();

        // 2. Cria tratamento com procedimento id=2 (Clareamento Dental = 2 períodos = 60 min)
        String tratJson = String.format("""
                {
                  "pacienteId": %d,
                  "descricao": "Clareamento completo",
                  "dataInicio": "2026-12-10",
                  "procedimentoIds": [2]
                }
                """, pacId);
        MvcResult tratRes = mockMvc.perform(post("/api/tratamentos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(tratJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.duracaoMinutos").value(60))
                .andReturn();
        int tratId = objectMapper.readTree(tratRes.getResponse().getContentAsString()).get("id").asInt();

        // 3. Agendamento fora do horário (20:00 + 60min = 21:00 > 20:00) deve falhar (RN-10)
        String agForaHorario = String.format("""
                {"pacienteId":%d,"clinicaId":1,"dentistaId":1,"tratamentoId":%d,"dataHoraInicio":"2026-12-15T19:30:00"}
                """, pacId, tratId);
        mockMvc.perform(post("/api/agendamentos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(agForaHorario))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("horário de funcionamento")));

        // 4. Agendamento válido às 10:00 -> término às 11:00
        String agValido = String.format("""
                {"pacienteId":%d,"clinicaId":1,"dentistaId":1,"tratamentoId":%d,"dataHoraInicio":"2026-12-15T10:00:00"}
                """, pacId, tratId);
        mockMvc.perform(post("/api/agendamentos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(agValido))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.dataHoraFim").value("2026-12-15T11:00:00"));

        // 5. Agendamento conflitante às 10:30 na mesma clínica deve falhar (RN-11)
        String agConflito = String.format("""
                {"pacienteId":%d,"clinicaId":1,"dentistaId":2,"tratamentoId":%d,"dataHoraInicio":"2026-12-15T10:30:00"}
                """, pacId, tratId);
        mockMvc.perform(post("/api/agendamentos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(agConflito))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Já existe um agendamento")));
    }

    @Test
    void deveListarEstoqueAgrupadoECalcularDataAvisoLote() throws Exception {
        mockMvc.perform(get("/api/estoque")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(3))));

        String novoLote = """
                {
                  "quantidadeDisponivel": 4.500,
                  "dataValidade": "2027-05-30",
                  "prazoAvisoDias": 20
                }
                """;
        mockMvc.perform(post("/api/estoque/insumos/1/lotes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(novoLote))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.dataAviso").value("2027-05-10"));
    }
}
