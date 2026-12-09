package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.DestinatarioAlerta;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DestinatarioAlertaRepository extends JpaRepository<DestinatarioAlerta, Integer> {
    List<DestinatarioAlerta> findByAtivoTrue();
    boolean existsByEmailIgnoreCase(String email);
}
