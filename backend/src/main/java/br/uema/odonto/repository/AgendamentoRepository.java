package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.Agendamento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface AgendamentoRepository extends JpaRepository<Agendamento, Integer> {

    @Query("SELECT a FROM Agendamento a WHERE " +
           "(:clinicaId IS NULL OR a.clinica.id = :clinicaId) AND " +
           "(:inicio IS NULL OR a.dataHoraInicio >= :inicio) AND " +
           "(:fim IS NULL OR a.dataHoraInicio <= :fim) " +
           "ORDER BY a.dataHoraInicio ASC")
    List<Agendamento> buscarPorFiltro(
            @Param("clinicaId") Integer clinicaId,
            @Param("inicio") LocalDateTime inicio,
            @Param("fim") LocalDateTime fim);

    @Query("SELECT COUNT(a) FROM Agendamento a WHERE " +
           "a.clinica.id = :clinicaId AND " +
           "a.status <> br.uema.odonto.domain.entity.Agendamento$StatusAgendamento.CANCELADO AND " +
           "(:ignoreId IS NULL OR a.id <> :ignoreId) AND " +
           "a.dataHoraInicio < :fim AND a.dataHoraFim > :inicio")
    long countConflitos(
            @Param("clinicaId") Integer clinicaId,
            @Param("inicio") LocalDateTime inicio,
            @Param("fim") LocalDateTime fim,
            @Param("ignoreId") Integer ignoreId);
}
