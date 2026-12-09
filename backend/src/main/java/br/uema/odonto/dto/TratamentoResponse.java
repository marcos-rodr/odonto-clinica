package br.uema.odonto.dto;

import br.uema.odonto.domain.entity.*;
import java.time.LocalDate;
import java.util.List;

public record TratamentoResponse(
        Integer id,
        Paciente paciente,
        String descricao,
        LocalDate dataInicio,
        LocalDate dataFim,
        String status,
        List<Procedimento> procedimentos,
        List<MedicamentoInfo> medicamentos,
        int totalPeriodos,
        int duracaoMinutos
) {
    public record MedicamentoInfo(Integer id, String nome, String observacao) {}
}
