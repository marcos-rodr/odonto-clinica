package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.RegistroClinico;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RegistroClinicoRepository extends JpaRepository<RegistroClinico, Integer> {
    List<RegistroClinico> findByProntuario_IdOrderByDataRegistroDesc(Integer prontuarioId);
}
