package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.TratamentoMedicamento;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TratamentoMedicamentoRepository extends JpaRepository<TratamentoMedicamento, Integer> {
    List<TratamentoMedicamento> findByTratamentoId(Integer tratamentoId);
    void deleteByTratamentoId(Integer tratamentoId);
}
