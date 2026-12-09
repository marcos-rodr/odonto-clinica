package br.uema.odonto.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.List;

public record TratamentoRequest(
        @NotNull(message = "Paciente é obrigatório") Integer pacienteId,
        String descricao,
        @NotNull(message = "Data de início é obrigatória") LocalDate dataInicio,
        LocalDate dataFim,
        String status,
        @NotNull(message = "Procedimentos são obrigatórios") List<Integer> procedimentoIds,
        List<MedicamentoItemRequest> medicamentos
) {
    public record MedicamentoItemRequest(
            @NotNull Integer medicamentoId,
            String observacao
    ) {}
}
