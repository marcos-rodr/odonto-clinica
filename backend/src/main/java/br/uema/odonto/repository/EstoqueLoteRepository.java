package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.EstoqueLote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface EstoqueLoteRepository extends JpaRepository<EstoqueLote, Integer> {
    List<EstoqueLote> findByInsumoIdOrderByDataValidadeAsc(Integer insumoId);

    @Modifying
    @Query("DELETE FROM EstoqueLote l WHERE l.insumo.id = :insumoId")
    int excluirPorInsumo(@Param("insumoId") Integer insumoId);

    @Query("SELECT COALESCE(SUM(l.quantidadeDisponivel), 0) FROM EstoqueLote l " +
           "WHERE l.insumo.id = :insumoId AND l.dataValidade >= :hoje")
    BigDecimal calcularQuantidadeValida(@Param("insumoId") Integer insumoId, @Param("hoje") LocalDate hoje);

    @Query("SELECT l FROM EstoqueLote l WHERE l.dataValidade >= :hoje AND l.dataAviso <= :hoje AND l.quantidadeDisponivel > 0 ORDER BY l.dataValidade ASC")
    List<EstoqueLote> findLotesProximosVencimento(@Param("hoje") LocalDate hoje);
}
