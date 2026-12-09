package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.AlertaEstoque;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface AlertaEstoqueRepository extends JpaRepository<AlertaEstoque, Integer> {
    List<AlertaEstoque> findAllByOrderByDataHoraDesc();

    Optional<AlertaEstoque> findTopByInsumoIdAndDestinatarioIdAndStatusOrderByDataHoraDesc(
            Integer insumoId, Integer destinatarioId, AlertaEstoque.StatusAlerta status);

    boolean existsByInsumoIdAndDestinatarioIdAndStatusAndDataHoraAfter(
            Integer insumoId, Integer destinatarioId, AlertaEstoque.StatusAlerta status, LocalDateTime after);
}
