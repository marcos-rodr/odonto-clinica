package br.uema.odonto.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

public record AgendamentoRequest(
        @NotNull(message = "Paciente é obrigatório") Integer pacienteId,
        @NotNull(message = "Clínica é obrigatória") Integer clinicaId,
        @NotNull(message = "Dentista é obrigatório") Integer dentistaId,
        @NotNull(message = "Tratamento é obrigatório") Integer tratamentoId,
        @NotNull(message = "Data/hora de início é obrigatória") LocalDateTime dataHoraInicio,
        Boolean permitirConflitoRecursoDiferente
) {}
