package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.Historico;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface HistoricoRepository extends JpaRepository<Historico, Integer> {
    List<Historico> findAllByOrderByDataHoraDesc();
    List<Historico> findByTabelaAfetadaOrderByDataHoraDesc(String tabelaAfetada);
}
