package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.TratamentoProcedimento;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TratamentoProcedimentoRepository extends JpaRepository<TratamentoProcedimento, Integer> {
    List<TratamentoProcedimento> findByTratamentoId(Integer tratamentoId);
    void deleteByTratamentoId(Integer tratamentoId);
}
