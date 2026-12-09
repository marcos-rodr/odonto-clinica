package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.AlertaEstoque;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface AlertaEstoqueRepository extends JpaRepository<AlertaEstoque, Integer> {
    List<AlertaEstoque> findAllByOrderByDataHoraDesc();

    @Modifying
    @Query("DELETE FROM AlertaEstoque a WHERE a.insumo.id = :insumoId")
    int excluirPorInsumo(@Param("insumoId") Integer insumoId);

    Optional<AlertaEstoque> findTopByInsumoIdAndDestinatarioIdAndStatusOrderByDataHoraDesc(
            Integer insumoId, Integer destinatarioId, AlertaEstoque.StatusAlerta status);

    boolean existsByInsumoIdAndDestinatarioIdAndStatusAndDataHoraAfter(
            Integer insumoId, Integer destinatarioId, AlertaEstoque.StatusAlerta status, LocalDateTime after);
}
