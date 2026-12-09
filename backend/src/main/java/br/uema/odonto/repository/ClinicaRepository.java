package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.Clinica;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClinicaRepository extends JpaRepository<Clinica, Integer> {
}
