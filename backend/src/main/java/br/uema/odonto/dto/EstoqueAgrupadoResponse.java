package br.uema.odonto.dto;

import br.uema.odonto.domain.entity.EstoqueLote;
import java.math.BigDecimal;
import java.util.List;

public record EstoqueAgrupadoResponse(
        Integer insumoId,
        String nome,
        String unidadeMedida,
        BigDecimal quantidadeMinima,
        BigDecimal quantidadeDisponivel,
        boolean estoqueBaixo,
        List<EstoqueLote> lotes
) {}
