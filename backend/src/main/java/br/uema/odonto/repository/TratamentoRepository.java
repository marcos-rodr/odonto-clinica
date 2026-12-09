package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.Tratamento;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TratamentoRepository extends JpaRepository<Tratamento, Integer> {
    List<Tratamento> findByPacienteIdOrderByDataInicioDesc(Integer pacienteId);
}
