package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.Especialidade;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EspecialidadeRepository extends JpaRepository<Especialidade, Integer> {
    boolean existsByNomeIgnoreCase(String nome);
}
